/** Dados derivados para os gráficos e destaques do dashboard (funções puras). */
import { shiftMonth } from "@/lib/month";
import { round2 } from "@/lib/utils";
import type { Expense, Insights } from "@/types/expense";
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
