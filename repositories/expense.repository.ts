import type { Expense } from "@/types/expense";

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

/** A mesma mudança em vários gastos, gravada de uma vez. */
export async function updateExpenses(ids: readonly string[], change: (expense: Expense) => Expense): Promise<void> {
  const updatedAt = new Date().toISOString();
  const changed = new Map<string, Expense>(
    readAllExpenses()
      .filter((expense) => ids.includes(expense.id))
      .map((expense) => [expense.id, { ...change(expense), updatedAt }])
  );
  if (changed.size !== ids.length) throw new Error("Gasto não encontrado");

  await dataStore.write(
    (data) => ({ ...data, expenses: data.expenses.map((expense) => changed.get(expense.id) ?? expense) }),
    () => database.updateExpenses([...changed.values()])
  );
}
