/** O que os ciclos de um ano renderam. Tudo é calculado, nada é gravado. */
import { makeMonthKey, parseMonthKey } from "@/lib/month";
import { round2 } from "@/lib/utils";
import type { Expense } from "@/types/expense";
import type { EarningDay, Income } from "@/types/income";
import type { MonthKey } from "@/types/month";
import type { YearMonth, YearSummary } from "@/types/year";

import { summarizeMonth } from "./expense.service";
import { getCycleEarnings } from "./income.service";

/**
 * O primeiro mês em que a sobra conta (pedido do dono, 2026-12-29). O ganho dos meses anteriores veio das notas fiscais,
 * mas as contas deles não estão no app: a sobra sairia quase igual ao salário.
 */
export const LEFT_START: MonthKey = "2026-12";

/** Uma folga planejada é só plano: não conta como lançamento. */
const isLogged = ({ amount, isTimeOff }: EarningDay) => amount !== null && !isTimeOff;

/**
 * O ano de `month`, pelos ciclos que fecham em cada mês. O ganho inclui o ciclo em andamento; a sobra, só os
 * fechados a partir de `LEFT_START`, porque o mês aberto já tem todas as contas e ainda não tem todo o salário.
 */
export function getYearSummary(income: Income, expenses: Expense[], month: MonthKey, today: string): YearSummary {
  const { year } = parseMonthKey(month);
  let bills = 0;

  const months = Array.from({ length: 12 }, (_, index): YearMonth => {
    const key = makeMonthKey(year, index);
    const earnings = getCycleEarnings(income, key, today);
    if (!earnings.days.some(isLogged)) return { month: key, earned: 0, hasEntries: false, isOpen: false, left: null };

    const isOpen = earnings.end >= today;
    const monthBills = !isOpen && key >= LEFT_START ? summarizeMonth(expenses, key).total : null;
    bills = round2(bills + (monthBills ?? 0));
    return {
      month: key,
      earned: earnings.total,
      hasEntries: true,
      isOpen,
      left: monthBills === null ? null : round2(earnings.total - monthBills),
    };
  });

  const counted = months.filter(({ left }) => left !== null);
  return {
    year,
    months,
    earned: round2(months.reduce((sum, { earned }) => sum + earned, 0)),
    loggedMonths: months.filter(({ hasEntries }) => hasEntries).length,
    leftMonths: counted.length,
    expenses: bills,
    left: counted.length > 0 ? round2(counted.reduce((sum, { left }) => sum + (left ?? 0), 0)) : null,
  };
}
