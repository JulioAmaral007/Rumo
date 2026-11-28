import { readStorage, writeStorage } from "@/lib/local-storage/storage";
import { EMPTY_INCOME, incomeSchema } from "@/schemas/income.schema";
import type { Income } from "@/types/income";

const STORAGE_KEY = "rumo:income";

/** Assim como nos gastos, dado inválido lança erro em vez de virar vazio. */
export function parseIncome(raw: string): Income {
  return incomeSchema.parse(JSON.parse(raw));
}

export function readRawIncome(): string {
  return readStorage(STORAGE_KEY) ?? JSON.stringify(EMPTY_INCOME);
}

export function readIncome(): Income {
  return parseIncome(readRawIncome());
}

export function saveIncome(income: Income): void {
  writeStorage(STORAGE_KEY, income);
}
