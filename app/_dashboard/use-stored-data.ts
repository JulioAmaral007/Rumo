"use client";

import { useMemo, useSyncExternalStore } from "react";

import { subscribeStorage } from "@/lib/local-storage/storage";
import { parseExpenses, readRawExpenses } from "@/repositories/expense.repository";
import { parseIncome, readRawIncome } from "@/repositories/income.repository";
import type { Expense } from "@/types/expense";
import type { Income } from "@/types/income";

type StoredDataState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; expenses: Expense[]; income: Income };

/** O texto guardado serve de snapshot estável; `null` quando o navegador bloqueia o armazenamento. */
function readSafely(read: () => string): () => string | null {
  return () => {
    try {
      return read();
    } catch {
      return null;
    }
  };
}

const getExpensesSnapshot = readSafely(readRawExpenses);
const getIncomeSnapshot = readSafely(readRawIncome);

/** No servidor não há localStorage. */
function getServerSnapshot(): undefined {
  return undefined;
}

type Snapshot = string | null | undefined;

/** Salário e gastos salvos, atualizados a cada gravação (desta aba ou de outra). */
export function useStoredData(): StoredDataState {
  const rawExpenses = useSyncExternalStore<Snapshot>(subscribeStorage, getExpensesSnapshot, getServerSnapshot);
  const rawIncome = useSyncExternalStore<Snapshot>(subscribeStorage, getIncomeSnapshot, getServerSnapshot);

  return useMemo<StoredDataState>(() => {
    if (rawExpenses === undefined || rawIncome === undefined) return { status: "loading" };
    if (rawExpenses === null || rawIncome === null) return { status: "error" };
    try {
      return { status: "ready", expenses: parseExpenses(rawExpenses), income: parseIncome(rawIncome) };
    } catch (error) {
      console.error(error);
      return { status: "error" };
    }
  }, [rawExpenses, rawIncome]);
}
