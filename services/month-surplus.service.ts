/**
 * A sobra de um mês e a divisão dela, do mesmo jeito que o painel calcula para o card "O que fazer com a sobra", para
 * quem só precisa dela (o card "Limites" e o prompt de análise).
 */
import { shiftMonth } from "@/lib/month";
import * as expenseService from "@/services/expense.service";
import * as incomeService from "@/services/income.service";
import * as overviewService from "@/services/overview.service";
import * as surplusService from "@/services/surplus.service";
import type { Expense } from "@/types/expense";
import type { Income } from "@/types/income";
import type { MonthKey } from "@/types/month";
import type { Reserve, SurplusPlan } from "@/types/overview";

interface MonthSurplusInput {
  income: Income;
  expenses: Expense[];
  reserve: Reserve;
  month: MonthKey;
  today: string;
}

export function getMonthSurplusPlan({ income, expenses, reserve, month, today }: MonthSurplusInput): SurplusPlan | null {
  const monthSummary = expenseService.summarizeMonth(expenses, month);
  const earnings = incomeService.getCycleEarnings(income, month, today);
  const upcoming = expenseService.getForecast(expenses, shiftMonth(month, 1), surplusService.SURPLUS_LOOKAHEAD_MONTHS);
  return surplusService.getSurplusPlan({
    balance: incomeService.getBalance(income, monthSummary, today),
    close: overviewService.getMonthClose(earnings, monthSummary, today),
    reserve,
    singles: monthSummary.singleTotal,
    upcoming: incomeService.getBalances(income, upcoming, today),
    hourlyRate: income.hourlyRate,
  });
}
