/**
 * Folgas planejadas: dias úteis que ainda vêm e não vão ser trabalhados. São guardadas como um lançamento de valor zero
 * **sem horas** (`isTimeOff`, em income.service): "Não trabalhei" guarda zero horas, e é isso que separa os dois.
 */
import { addDaysToDate } from "@/lib/month";
import { round2 } from "@/lib/utils";
import * as incomeRepository from "@/repositories/income.repository";
import type { TimeOffInput } from "@/schemas/time-off.schema";
import type { Expense } from "@/types/expense";
import type { Income } from "@/types/income";
import type { MonthKey } from "@/types/month";
import type { TimeOffMonth, TimeOffPeriod } from "@/types/time-off";

import { summarizeMonth } from "./expense.service";
import { getBalance, isTimeOff, isWorkDay } from "./income.service";
import { getPayMonth } from "./pay-cycle.service";

// ---------------------------------------------------------------------------------------------------------------
// Cálculos (funções puras)

/** Os dias úteis do período ainda sem lançamento: só eles viram folga (o que já foi lançado não muda). */
export function getTimeOffDates(income: Pick<Income, "daily">, { start, end }: TimeOffInput): string[] {
  const dates: string[] = [];
  for (let date = start; date <= end; date = addDaysToDate(date, 1)) {
    if (isWorkDay(date) && income.daily[date] === undefined) dates.push(date);
  }
  return dates;
}

/** De `from` em diante, o primeiro dia útil ainda sem lançamento: é onde a janela de folgas começa. */
export function getNextFreeWorkDay(income: Pick<Income, "daily">, from: string): string {
  let date = from;
  while (!isWorkDay(date) || income.daily[date] !== undefined) date = addDaysToDate(date, 1);
  return date;
}

/** Quanto a folga tira de cada salário, e a sobra prevista do mês antes e depois dela. */
export function getTimeOffImpact(income: Income, expenses: Expense[], dates: string[], today: string): TimeOffMonth[] {
  const daysByMonth = new Map<MonthKey, number>();
  for (const date of dates) {
    const month = getPayMonth(date, income.payCycle);
    daysByMonth.set(month, (daysByMonth.get(month) ?? 0) + 1);
  }
  const planned: Income = {
    ...income,
    daily: { ...income.daily, ...Object.fromEntries(dates.map((date) => [date, 0])) },
  };

  return [...daysByMonth].flatMap(([month, days]) => {
    const summary = summarizeMonth(expenses, month);
    const before = getBalance(income, summary, today).balance;
    const after = getBalance(planned, summary, today).balance;
    return before === null || after === null ? [] : [{ month, days, cost: round2(before - after), before, after }];
  });
}

/** `true` quando não há dia útil entre as duas datas: a folga continua a mesma. */
function isSamePeriod(previous: string, next: string): boolean {
  for (let date = addDaysToDate(previous, 1); date < next; date = addDaysToDate(date, 1)) {
    if (isWorkDay(date)) return false;
  }
  return true;
}

/** As folgas de hoje em diante, em períodos, da mais próxima para a mais distante. */
export function getTimeOffPeriods(income: Pick<Income, "daily" | "hours">, today: string): TimeOffPeriod[] {
  const periods: TimeOffPeriod[] = [];
  const dates = Object.keys(income.daily)
    .filter((date) => date >= today && isTimeOff(income, date))
    .sort();

  for (const date of dates) {
    const last = periods.at(-1);
    if (last && isSamePeriod(last.end, date)) {
      last.end = date;
      last.dates.push(date);
    } else {
      periods.push({ start: date, end: date, dates: [date] });
    }
  }
  return periods;
}

// ---------------------------------------------------------------------------------------------------------------
// Gravações

/** Marca os dias úteis livres do período e devolve quais foram (vazio = nada a marcar, nada gravado). */
export async function planTimeOff(input: TimeOffInput): Promise<string[]> {
  const dates = getTimeOffDates(incomeRepository.readIncome(), input);
  if (dates.length > 0) await incomeRepository.saveTimeOff(dates);
  return dates;
}

/** Desmarca só o que ainda é folga: um dia que ganhou horas nesse meio tempo fica. */
export async function removeTimeOff(dates: string[]): Promise<void> {
  const income = incomeRepository.readIncome();
  const marked = dates.filter((date) => isTimeOff(income, date));
  if (marked.length > 0) await incomeRepository.deleteTimeOff(marked);
}
