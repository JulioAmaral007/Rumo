import type { MonthKey } from "./month";

export interface YearMonth {
  month: MonthKey;
  earned: number;
  /** Tem ao menos um dia lançado. */
  hasEntries: boolean;
  /** Tem lançamento e o ciclo ainda não fechou. */
  isOpen: boolean;
  /** Ganho menos as contas; `null` sem lançamento, com o ciclo aberto ou antes de `LEFT_START`. */
  left: number | null;
}

/** O que os ciclos de um ano renderam. Mês sem lançamento fica de fora de tudo. */
export interface YearSummary {
  year: number;
  /** De janeiro a dezembro. */
  months: YearMonth[];
  earned: number;
  loggedMonths: number;
  /** Os meses que entram em `left`: fechados e a partir de `LEFT_START`. */
  leftMonths: number;
  /** As contas desses meses. */
  expenses: number;
  /** O que sobrou nesses meses; `null` sem nenhum. */
  left: number | null;
}
