import { addDaysToDate, dateInMonth, openMonthKey, shiftMonth, weekdayOfDate } from "@/lib/month";
import { round2 } from "@/lib/utils";
import * as incomeRepository from "@/repositories/income.repository";
import type { DailyHoursInput, WorkSettingsInput } from "@/schemas/income.schema";
import type { ForecastMonth, MonthSummary } from "@/types/expense";
import type {
  CoverageSummary,
  CycleEarnings,
  DayEntry,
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

/**
 * Os ganhos do ciclo e o salário previsto: cada dia lançado vale o que foi lançado; cada dia útil
 * ainda sem lançamento vale a jornada combinada. Assim o previsto sobe quando um dia rende mais e
 * desce quando rende menos.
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
    const planned = WORK_WEEKDAYS.includes(weekdayOfDate(date)) ? dailyPlan : 0;
    accumulated = round2(accumulated + (amount ?? 0));
    projected = round2(projected + (amount ?? planned));
    plan = round2(plan + planned);
    const hours = income.hours[date] ?? null;
    days.push({ date, day: Number(date.slice(8, 10)), amount, hours, planned, accumulated, projected });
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
    isUnknown: month < openMonthKey(today) && days.every((day) => day.amount === null),
  };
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

/** A renda cobre os próximos meses? */
export function summarizeCoverage(balances: MonthBalance[]): CoverageSummary {
  const known = balances.filter((item) => item.balance !== null);
  const byBalance = [...known].sort((a, b) => (a.balance ?? 0) - (b.balance ?? 0));

  return {
    months: known.length,
    shortMonths: known.filter((item) => (item.balance ?? 0) < 0),
    accumulated: round2(known.reduce((sum, item) => sum + (item.balance ?? 0), 0)),
    tightest: byBalance[0] ?? null,
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Gravações

/** Muda o valor da hora e a jornada: recalcula os dias sem lançamento; os lançados não mudam. */
export function setWorkSettings(settings: WorkSettingsInput): void {
  incomeRepository.saveIncome({ ...incomeRepository.readIncome(), ...settings });
}

/** Grava o dia com as horas dele; sem horas, não sobra registro antigo delas. */
function saveDay(date: string, entry: DayEntry | null): void {
  const income = incomeRepository.readIncome();
  const daily = { ...income.daily };
  const hours = { ...income.hours };
  delete daily[date];
  delete hours[date];
  if (entry) daily[date] = entry.amount;
  if (entry?.hours) hours[date] = entry.hours;
  incomeRepository.saveIncome({ ...income, daily, hours });
}

/**
 * Um lançamento por dia: lançar de novo no mesmo dia substitui. O valor é calculado com o valor da
 * hora de agora e fica gravado, então reajustes não mudam os dias já lançados.
 */
export function setDailyHours({ date, morning, afternoon }: DailyHoursInput, today: string): void {
  if (date > today) throw new Error("Não dá para lançar um dia que ainda não chegou");

  const hours = { morning, afternoon };
  const { hourlyRate } = incomeRepository.readIncome();
  saveDay(date, { amount: getHoursValue(hours, hourlyRate), hours });
}

/** Apaga o dia e devolve o que havia, para o "Desfazer". */
export function removeDailyEarning(date: string): DayEntry | null {
  const income = incomeRepository.readIncome();
  const amount = income.daily[date];
  const previous = amount === undefined ? null : { amount, hours: income.hours[date] };
  saveDay(date, null);
  return previous;
}

/** Devolve um lançamento apagado exatamente como estava, sem recalcular o valor. */
export function restoreDailyEarning(date: string, entry: DayEntry): void {
  saveDay(date, entry);
}
