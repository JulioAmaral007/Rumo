import type { Asset } from "./asset";
import type { Expense } from "./expense";
import type { Income } from "./income";
import type { Portfolio } from "./investment";

/** Tudo o que o app guarda de um usuário. */
export interface AppData {
  expenses: Expense[];
  income: Income;
  portfolio: Portfolio;
  /** Ações, FIIs, ETFs e Tesouro Direto. */
  assets: Asset[];
}
