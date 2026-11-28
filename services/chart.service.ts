/** Dados derivados para os gráficos e destaques do dashboard (funções puras). */
import { monthsBetween, shiftMonth } from "@/lib/month";
import { round2 } from "@/lib/utils";
import type { BreakdownItem, Expense, Insights, InstallmentExpense, MonthSummary, TimelineRow } from "@/types/expense";
import type { CumulativeMonth, MonthBalance } from "@/types/income";
import type { MonthKey } from "@/types/month";

import { getLastMonth, getOpenInstallmentsTotal } from "./expense.service";

/** Parcelados que ainda têm parcela em `from` ou depois, com o mês em que acabam. */
function openInstallments(expenses: Expense[], from: MonthKey) {
  return expenses.flatMap((expense) => {
    if (expense.deletedAt || expense.kind !== "installment") return [];
    const lastMonth = getLastMonth(expense) ?? expense.startMonth;
    return lastMonth >= from ? [{ expense, lastMonth }] : [];
  });
}

export function getInsights(expenses: Expense[], today: MonthKey): Insights {
  const open = openInstallments(expenses, today);
  const lastMonths = open.map((item) => item.lastMonth).sort();
  const firstToEnd = lastMonths[0];
  const lastToEnd = lastMonths.at(-1);
  const ending = open.filter((item) => item.lastMonth === firstToEnd);

  return {
    openTotal: getOpenInstallmentsTotal(expenses, today),
    openCount: open.length,
    nextRelief: firstToEnd
      ? {
          month: shiftMonth(firstToEnd, 1),
          amount: round2(ending.reduce((sum, item) => sum + item.expense.amount, 0)),
          names: ending.map((item) => item.expense.name),
        }
      : null,
    freeFrom: lastToEnd ? shiftMonth(lastToEnd, 1) : null,
  };
}

/** Linhas da linha do tempo, na janela de `count` meses a partir de `from`; quem acaba antes vem primeiro. */
export function getTimeline(expenses: Expense[], from: MonthKey, count: number): TimelineRow[] {
  const windowEnd = shiftMonth(from, count - 1);
  const toRow = ({ expense, lastMonth }: { expense: InstallmentExpense; lastMonth: MonthKey }): TimelineRow => {
    const firstVisible = expense.startMonth > from ? expense.startMonth : from;
    return {
      id: expense.id,
      name: expense.name,
      amount: expense.amount,
      startIndex: monthsBetween(from, firstVisible),
      endIndex: Math.min(count - 1, monthsBetween(from, lastMonth)),
      continues: lastMonth > windowEnd,
      lastMonth,
      remaining: monthsBetween(firstVisible, lastMonth) + 1,
      installments: expense.installments,
    };
  };

  return openInstallments(expenses, from)
    .filter(({ expense }) => expense.startMonth <= windowEnd)
    .map(toRow)
    .sort((a, b) => a.lastMonth.localeCompare(b.lastMonth) || b.amount - a.amount);
}

/** Os maiores gastos do mês; o que passar de `limit` linhas vira um item só. */
export function getBreakdown(summary: MonthSummary, limit = 7): BreakdownItem[] {
  const share = (amount: number) => (summary.total > 0 ? amount / summary.total : 0);
  const ranked = [...summary.fixed, ...summary.installments, ...summary.singles]
    .sort((a, b) => b.amount - a.amount)
    .map(
      (occurrence): BreakdownItem => ({
        id: occurrence.expense.id,
        name: occurrence.expense.name,
        amount: occurrence.amount,
        kind: occurrence.expense.kind,
        share: share(occurrence.amount),
      })
    );

  if (ranked.length <= limit) return ranked;

  const rest = ranked.slice(limit - 1);
  const restAmount = round2(rest.reduce((sum, item) => sum + item.amount, 0));
  return [
    ...ranked.slice(0, limit - 1),
    { id: "rest", name: `Outros ${rest.length} gastos`, amount: restAmount, kind: null, share: share(restAmount) },
  ];
}

/** Escala do eixo: de zero até um teto "redondo", em poucos passos iguais. */
export function getAxisScale(maxValue: number, steps = 5): { max: number; ticks: number[] } {
  const rawStep = Math.max(maxValue, 1) / steps;
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const factor = [1, 2, 2.5, 5, 10].find((candidate) => candidate * magnitude >= rawStep) ?? 10;
  const step = factor * magnitude;
  const count = Math.max(1, Math.ceil(Math.max(maxValue, 1) / step));
  return { max: step * count, ticks: Array.from({ length: count + 1 }, (_, index) => index * step) };
}

/** Como `getAxisScale`, para valores dos dois lados do zero, com o mesmo passo em cima e embaixo. */
export function getDivergingScale(
  minValue: number,
  maxValue: number,
  steps = 4
): { min: number; max: number; ticks: number[] } {
  const low = Math.min(0, minValue);
  const high = Math.max(0, maxValue);
  const { ticks } = getAxisScale(Math.max(high - low, 1), steps);
  const step = ticks[1] ?? 1;
  const below = Math.ceil(-low / step);
  const above = Math.max(below === 0 ? 1 : 0, Math.ceil(high / step));

  return {
    min: below === 0 ? 0 : -below * step,
    max: above * step,
    ticks: Array.from({ length: below + above + 1 }, (_, index) => (index - below) * step),
  };
}

/** Soma corrida das sobras e faltas; meses sem salário informado não mudam o acumulado. */
export function getCumulative(balances: MonthBalance[]): CumulativeMonth[] {
  let accumulated = 0;
  return balances.map(({ month, balance }) => {
    accumulated = round2(accumulated + (balance ?? 0));
    return { month, balance, accumulated };
  });
}
