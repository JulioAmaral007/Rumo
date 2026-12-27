import type { MonthKey } from "./month";

/** Folgas seguidas, marcadas de hoje em diante. Fim de semana e feriado no meio não a dividem. */
export interface TimeOffPeriod {
  /** Primeiro e último dia útil marcados ("YYYY-MM-DD"). */
  start: string;
  end: string;
  /** Os dias úteis marcados. */
  dates: string[];
}

/** O que a folga faz com o salário de um mês. */
export interface TimeOffMonth {
  month: MonthKey;
  days: number;
  /** Quanto deixa de entrar. */
  cost: number;
  /** A sobra prevista antes e depois dela. */
  before: number;
  after: number;
}
