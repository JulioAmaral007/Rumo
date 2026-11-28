import { readStorage, writeStorage } from "@/lib/local-storage/storage";
import { storedExpensesSchema } from "@/schemas/expense.schema";
import type { Expense } from "@/types/expense";

const STORAGE_KEY = "rumo:expenses";

/**
 * Texto guardado → lista (inclusive os removidos). Dado inválido lança erro em vez de virar
 * lista vazia: senão a próxima gravação apagaria o que estava salvo.
 */
export function parseExpenses(raw: string): Expense[] {
  return storedExpensesSchema.parse(JSON.parse(raw));
}

/** O texto cru, que serve de "snapshot" estável para o React saber quando algo mudou. */
export function readRawExpenses(): string {
  return readStorage(STORAGE_KEY) ?? "[]";
}

export function readAllExpenses(): Expense[] {
  return parseExpenses(readRawExpenses());
}

export function replaceAllExpenses(expenses: Expense[]): void {
  writeStorage(STORAGE_KEY, expenses);
}

export function insertExpense(expense: Expense): void {
  replaceAllExpenses([...readAllExpenses(), expense]);
}

export function updateExpense(id: string, change: (expense: Expense) => Expense): void {
  const all = readAllExpenses();
  const index = all.findIndex((expense) => expense.id === id);
  if (index === -1) throw new Error("Gasto não encontrado");

  all[index] = { ...change(all[index]), updatedAt: new Date().toISOString() };
  replaceAllExpenses(all);
}
