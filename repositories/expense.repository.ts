import type { Expense } from "@/types/expense";
import type { Investment, SavingsChange } from "@/types/investment";

import * as database from "./database";
import { dataStore } from "./data-store";

/** Inclusive os removidos. */
export function readAllExpenses(): Expense[] {
  return dataStore.getData().expenses;
}

export async function insertExpense(expense: Expense): Promise<void> {
  await dataStore.write(
    (data) => ({ ...data, expenses: [...data.expenses, expense] }),
    () => database.insertExpense(expense)
  );
}

export async function updateExpense(id: string, change: (expense: Expense) => Expense): Promise<void> {
  const current = readAllExpenses().find((expense) => expense.id === id);
  if (!current) throw new Error("Gasto não encontrado");

  const next = { ...change(current), updatedAt: new Date().toISOString() };
  await dataStore.write(
    (data) => ({ ...data, expenses: data.expenses.map((expense) => (expense.id === id ? next : expense)) }),
    () => database.updateExpense(next)
  );
}

const withInvestment = (items: Investment[], next: Investment): Investment[] =>
  items.some((item) => item.id === next.id) ? items.map((item) => (item.id === next.id ? next : item)) : [...items, next];

/**
 * A mesma mudança em vários gastos, gravada de uma vez. `savings` é o depósito na reserva que vai junto: se ele falhar,
 * os gastos voltam ao que eram.
 */
export async function updateExpenses(
  ids: readonly string[],
  change: (expense: Expense) => Expense,
  savings: SavingsChange | null = null
): Promise<void> {
  const updatedAt = new Date().toISOString();
  const previous = readAllExpenses().filter((expense) => ids.includes(expense.id));
  const changed = new Map<string, Expense>(
    previous.map((expense) => [expense.id, { ...change(expense), updatedAt }])
  );
  if (changed.size !== ids.length) throw new Error("Gasto não encontrado");

  await dataStore.write(
    (data) => ({
      ...data,
      expenses: data.expenses.map((expense) => changed.get(expense.id) ?? expense),
      portfolio: savings
        ? { ...data.portfolio, items: withInvestment(data.portfolio.items, savings.next) }
        : data.portfolio,
    }),
    async () => {
      await database.updateExpenses([...changed.values()]);
      if (!savings) return;
      try {
        await database.upsertInvestment(savings.next);
      } catch (error) {
        await database.updateExpenses(previous).catch(() => undefined);
        throw error;
      }
    }
  );
}
