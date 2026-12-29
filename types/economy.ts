import type { MonthKey } from "./month";

/** O IPCA de 12 meses, em % (5,5). */
export interface Inflation {
  annualRate: number;
  /** `forecast`: a previsão do mercado para os próximos 12 meses (Focus); `past`: os 12 meses que já passaram. */
  source: "forecast" | "past";
  /** "YYYY-MM-DD": o dia da previsão, ou o começo do último mês contado. */
  date: string;
}

/** O IPCA de um mês, em % (0,36). */
export interface InflationMonth {
  month: MonthKey;
  rate: number;
}

/** O que a rota `/api/inflation` devolve. */
export interface InflationReport {
  /** `null` quando nem a previsão nem o IPCA de 12 meses vieram. */
  annual: Inflation | null;
  /** Os meses já publicados, do mais antigo para o mais novo; vazio quando não vieram. */
  months: InflationMonth[];
}

/** Quantos reais vale um dólar (PTAX, venda), e o dia da cotação: o pedido ou o último dia útil antes dele. */
export interface DollarRate {
  rate: number;
  date: string;
}
