import { getHolidayName } from "@/lib/holidays";
import { addDaysToDate, dateInMonth, currentMonthKey, shiftMonth, weekdayOfDate } from "@/lib/month";
import { round2 } from "@/lib/utils";
import * as incomeRepository from "@/repositories/income.repository";
import type { DailyHoursInput, WorkSettingsInput } from "@/schemas/income.schema";
import type { ForecastMonth, MonthSummary } from "@/types/expense";
import type {
  CatchUp,
  CycleEarnings,
  CycleHours,
  CycleRecovery,
  DayEntry,
  EarningDay,
  EarningsGoal,
  Income,
  MonthBalance,
  PayCycle,
  WorkedHours,
} from "@/types/income";
import type { MonthKey } from "@/types/month";

/** O salário fecha no dia 25: o ciclo seguinte começa no 26. */
const CYCLE_START_DAY = 26;

/** Segunda a sexta. Fim de semana só conta quando é lançado. */
const WORK_WEEKDAYS = [1, 2, 3, 4, 5];

// ---------------------------------------------------------------------------------------------------------------
// Cálculos (funções puras)

/** O salário de um mês é o ciclo que fecha nele (dezembro: 26/11 a 25/12). */
export function getPayCycle(month: MonthKey): PayCycle {
  return {
    month,
    start: dateInMonth(shiftMonth(month, -1), CYCLE_START_DAY),
    end: dateInMonth(month, CYCLE_START_DAY - 1),
  };
}

/** Em qual salário entra o que foi ganho em `date`. */
export function getPayMonth(date: string): MonthKey {
  const month = date.slice(0, 7);
  return Number(date.slice(8, 10)) >= CYCLE_START_DAY ? shiftMonth(month, 1) : month;
}

/** O valor de um dia normal de trabalho. */
export function getDailyPlan({ hourlyRate, hoursPerDay }: Income): number {
  return round2(hourlyRate * hoursPerDay);
}

/** A jornada combinada em horas lançáveis, meio a meio entre manhã e tarde. */
export function getNormalDayHours(hoursPerDay: number): WorkedHours {
  const total = Math.round(hoursPerDay * 60);
  const morning = Math.ceil(total / 2);
  return { morning, afternoon: total - morning };
}

/** Quanto rendem as horas de um dia ao valor da hora. */
export function getHoursValue({ morning, afternoon }: WorkedHours, hourlyRate: number): number {
  return round2(((morning + afternoon) * hourlyRate) / 60);
}

/** Segunda a sexta que não é feriado nacional. */
function isWorkDay(date: string): boolean {
  return WORK_WEEKDAYS.includes(weekdayOfDate(date)) && getHolidayName(date) === null;
}

/** Quantos dias úteis tem o ciclo do mês (sem os feriados nacionais). */
export function countWorkDays(month: MonthKey): number {
  const { start, end } = getPayCycle(month);
  let count = 0;
  for (let date = start; date <= end; date = addDaysToDate(date, 1)) {
    if (isWorkDay(date)) count++;
  }
  return count;
}

/**
 * Os ganhos do ciclo e o salário previsto: cada dia lançado vale o que foi lançado; cada dia útil
 * ainda sem lançamento vale a jornada combinada. Assim o previsto sobe quando um dia rende mais e
 * desce quando rende menos. Feriado nacional não é dia útil: como o fim de semana, só conta quando é lançado.
 */
export function getCycleEarnings(income: Income, month: MonthKey, today: string): CycleEarnings {
  const cycle = getPayCycle(month);
  const dailyPlan = getDailyPlan(income);
  const days: CycleEarnings["days"] = [];
  let accumulated = 0;
  let projected = 0;
  let plan = 0;

  for (let date = cycle.start; date <= cycle.end; date = addDaysToDate(date, 1)) {
    const amount = income.daily[date] ?? null;
    const holiday = WORK_WEEKDAYS.includes(weekdayOfDate(date)) ? getHolidayName(date) : null;
    const planned = isWorkDay(date) ? dailyPlan : 0;
    accumulated = round2(accumulated + (amount ?? 0));
    projected = round2(projected + (amount ?? planned));
    plan = round2(plan + planned);
    const hours = income.hours[date] ?? null;
    days.push({ date, day: Number(date.slice(8, 10)), amount, hours, planned, holiday, accumulated, projected });
  }

  const workedDays = days.filter((day) => (day.amount ?? 0) > 0).length;
  const open = days.filter((day) => day.amount === null && day.planned > 0);

  return {
    ...cycle,
    days,
    total: accumulated,
    workedDays,
    average: workedDays > 0 ? round2(accumulated / workedDays) : 0,
    forecast: projected,
    plan,
    openDays: open.length,
    pendingDays: open.filter((day) => day.date < today).length,
    isUnknown: month < currentMonthKey(today) && days.every((day) => day.amount === null),
  };
}

/**
 * Quantos minutos de trabalho, no valor da hora de hoje, pagam um valor: a conta em horas, para quem ganha por hora.
 * Arredonda para cima, no minuto (é o trabalho que falta para pagar). `null` sem valor da hora.
 */
export function getWorkMinutes(amount: number, hourlyRate: number): number | null {
  if (hourlyRate <= 0) return null;
  return Math.ceil(round2((Math.max(0, amount) / hourlyRate) * 60));
}

/**
 * As horas lançadas no ciclo contra as do plano (cada dia útil na jornada combinada, a de hoje). Lançamento antigo,
 * feito só em valor, não tem horas: é contado à parte para a tela avisar, nunca convertido pelo valor da hora.
 */
export function getCycleHours(days: EarningDay[], hoursPerDay: number): CycleHours {
  const dayMinutes = Math.round(hoursPerDay * 60);
  let logged = 0;
  let planned = 0;
  let withoutHours = 0;

  for (const { date, amount, hours } of days) {
    if (isWorkDay(date)) planned += dayMinutes;
    if (hours) logged += hours.morning + hours.afternoon;
    else if (amount !== null && amount > 0) withoutHours += 1;
  }

  return { logged, planned, withoutHours };
}

/**
 * O que passou do dia normal repõe os dias que ficaram abaixo dele, do mais antigo para o mais novo,
 * não importa se o extra veio antes ou depois. No fim de semana e no feriado não há dia normal: tudo é extra.
 * Dia sem lançamento não é perdido (ainda conta no previsto).
 */
export function getRecovery(days: EarningDay[]): CycleRecovery {
  const extra = round2(days.reduce((sum, { amount, planned }) => sum + Math.max(0, (amount ?? 0) - planned), 0));
  const byDate: Record<string, number> = {};
  let available = extra;
  let lost = 0;

  for (const { date, amount, planned } of days) {
    if (amount === null || amount >= planned) continue;
    const shortfall = round2(planned - amount);
    const covered = Math.min(shortfall, available);
    lost = round2(lost + shortfall);
    if (covered > 0) byDate[date] = covered;
    available = round2(available - covered);
  }

  return { byDate, lost, recovered: round2(extra - available), surplus: available };
}

/**
 * Divide o que ainda falta recuperar pelos dias úteis que restam (hoje entra se não foi lançado). Dia que já
 * passou sem lançamento não conta: não dá mais para fazer hora extra nele. `null` sem nada a recuperar ou sem
 * dia sobrando.
 */
export function getCatchUp(
  days: EarningDay[],
  { lost, recovered }: CycleRecovery,
  { hourlyRate, hoursPerDay }: Pick<Income, "hourlyRate" | "hoursPerDay">,
  today: string
): CatchUp | null {
  const missing = round2(lost - recovered);
  const remaining = days.filter((day) => day.date >= today && day.amount === null && day.planned > 0).length;
  if (missing <= 0 || remaining === 0 || hourlyRate <= 0) return null;

  // Arredonda para cima, no minuto: fazendo o que está escrito, a falta é coberta. O `round2` tira o erro de ponto
  // flutuante, que viraria um minuto a mais.
  const extraMinutes = Math.ceil(round2((missing / hourlyRate) * 60) / remaining);
  return { days: remaining, minutesPerDay: Math.round(hoursPerDay * 60) + extraMinutes };
}

export function getEarningsGoal(earnings: CycleEarnings, expenses: number): EarningsGoal {
  const remaining = round2(Math.max(0, expenses - earnings.total));
  const covered = expenses > 0 ? earnings.days.find((day) => day.accumulated >= expenses) : undefined;

  return {
    remaining,
    daysNeeded: remaining > 0 && earnings.average > 0 ? Math.ceil(remaining / earnings.average) : null,
    coveredOn: covered?.date ?? null,
  };
}

/**
 * O salário do mês contra os gastos dele. Só fica sem valor um mês passado sem nenhum lançamento:
 * ali o previsto seria inventado.
 */
export function getBalance(income: Income, summary: MonthSummary, today: string): MonthBalance {
  const { month } = summary;
  const earnings = getCycleEarnings(income, month, today);
  const hasEntries = earnings.days.some((day) => day.amount !== null);
  const value = earnings.isUnknown ? null : earnings.forecast;

  return {
    month,
    income: value,
    earned: hasEntries ? earnings.total : null,
    expenses: summary.total,
    balance: value === null ? null : round2(value - summary.total),
  };
}

export function getBalances(income: Income, forecast: ForecastMonth[], today: string): MonthBalance[] {
  return forecast.map((summary) => getBalance(income, summary, today));
}

/**
 * A sobra prevista de um mês dividida em duas: a que o já ganho (lançado) paga depois dos gastos e a que só existe se o
 * resto do salário entrar (dias ainda sem lançamento). Sem nenhum lançamento, tudo é "a lançar". Sem sobra, as duas são 0.
 */
export function splitSurplus({ balance, earned, expenses }: MonthBalance): { secured: number; pending: number } {
  const surplus = Math.max(balance ?? 0, 0);
  const secured = Math.min(surplus, Math.max(round2((earned ?? 0) - expenses), 0));
  return { secured, pending: round2(surplus - secured) };
}

/** Os meses que a renda não cobre; sem salário informado não dá para dizer. */
export function getShortMonths(balances: MonthBalance[]): MonthBalance[] {
  return balances.filter((item) => item.balance !== null && item.balance < 0);
}

// ---------------------------------------------------------------------------------------------------------------
// Gravações

/** Muda o valor da hora e a jornada: recalcula os dias sem lançamento; os lançados não mudam. */
export async function setWorkSettings(settings: WorkSettingsInput): Promise<void> {
  await incomeRepository.saveWorkSettings(settings);
}

/**
 * Um lançamento por dia: lançar de novo no mesmo dia substitui. O valor é calculado com o valor da
 * hora de agora e fica gravado, então reajustes não mudam os dias já lançados.
 */
export async function setDailyHours({ date, morning, afternoon }: DailyHoursInput, today: string): Promise<void> {
  if (date > today) throw new Error("Não dá para lançar um dia que ainda não chegou");

  const hours = { morning, afternoon };
  const { hourlyRate } = incomeRepository.readIncome();
  await incomeRepository.saveDay(date, { amount: getHoursValue(hours, hourlyRate), hours });
}

/** Apaga o dia e devolve o que havia, para o "Desfazer". */
export async function removeDailyEarning(date: string): Promise<DayEntry | null> {
  const income = incomeRepository.readIncome();
  const amount = income.daily[date];
  const previous = amount === undefined ? null : { amount, hours: income.hours[date] };
  await incomeRepository.saveDay(date, null);
  return previous;
}

/** Devolve um lançamento apagado exatamente como estava, sem recalcular o valor. */
export async function restoreDailyEarning(date: string, entry: DayEntry): Promise<void> {
  await incomeRepository.saveDay(date, entry);
}
