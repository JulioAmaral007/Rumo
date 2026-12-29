import type { Asset } from "./asset";
import type { Expense } from "./expense";
import type { House, LinkedHouse } from "./house";
import type { Income } from "./income";
import type { Portfolio } from "./investment";
import type { PriceHistory } from "./price-history";
import type { Suggestions } from "./suggestion";
import type { Workout } from "./workout";

/** Tudo o que o app guarda de um usuário. */
export interface AppData {
  expenses: Expense[];
  income: Income;
  portfolio: Portfolio;
  /** Ações, FIIs, ETFs e Tesouro Direto. */
  assets: Asset[];
  /** Cargas de cada exercício e medidas do corpo. */
  workout: Workout;
  /** A pesquisa mensal de sugestões de compra, por mês. */
  suggestions: Suggestions;
  /** O preço de cada ativo por dia; `null` enquanto o banco não tem a tabela (`add-price-history.sql`). */
  priceHistory: PriceHistory | null;
  /** A casa dividida: contas, cartão e caixinhas. */
  house: House;
  /** A casa de outra conta ligada a esta (só leitura, fora do backup); `null` sem vínculo. */
  linkedHouse: LinkedHouse | null;
}
