import { addDaysToDate, dateInMonth, openMonthKey, shiftMonth, weekdayOfDate } from "@/lib/month";
import { round2 } from "@/lib/utils";
import * as incomeRepository from "@/repositories/income.repository";
import type { DailyEarningInput, WorkSettingsInput } from "@/schemas/income.schema";
import type { ForecastMonth, MonthSummary } from "@/types/expense";
import type { CoverageSummary, CycleEarnings, EarningsGoal, Income, MonthBalance, PayCycle } from "@/types/income";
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
    days.push({ date, day: Number(date.slice(8, 10)), amount, planned, accumulated, projected });
  }

  const workedDays = days.filter((day) => (day.amount ?? 0) > 0).length;

  return {
    ...cycle,
    days,
    total: accumulated,
    workedDays,
    average: workedDays > 0 ? round2(accumulated / workedDays) : 0,
    forecast: projected,
    plan,
    pendingDays: days.filter((day) => day.date < today && day.amount === null && day.planned > 0).length,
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
  const value = month < openMonthKey(today) && !hasEntries ? null : earnings.forecast;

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

/** Um valor por dia: lançar de novo no mesmo dia substitui. */
export function setDailyEarning({ date, amount }: DailyEarningInput, today: string): void {
  if (date > today) throw new Error("Não dá para lançar um dia que ainda não chegou");

  const income = incomeRepository.readIncome();
  incomeRepository.saveIncome({ ...income, daily: { ...income.daily, [date]: amount } });
}

/** Apaga o dia e devolve o valor que havia, para o "Desfazer". */
export function removeDailyEarning(date: string): number | null {
  const income = incomeRepository.readIncome();
  const daily = { ...income.daily };
  const previous = daily[date] ?? null;
  delete daily[date];
  incomeRepository.saveIncome({ ...income, daily });
  return previous;
}
