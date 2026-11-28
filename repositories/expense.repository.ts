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
