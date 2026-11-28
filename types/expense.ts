import type { MonthKey } from "./month";

interface BaseExpense {
  id: string;
  name: string;
  /** Primeiro mês em que o gasto conta (no parcelado, o mês da parcela 1). */
  startMonth: MonthKey;
  /** Último mês em que conta, quando foi encerrado antes; `null` = não foi encerrado. */
  endMonth: MonthKey | null;
  /** Meses já marcados como pagos. */
  paidMonths: MonthKey[];
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

/** Gasto que se repete todo mês (aluguel, internet, academia…). */
export interface FixedExpense extends BaseExpense {
  kind: "fixed";
  /** Valor que passa a valer a partir de cada mês. Sempre tem a chave `startMonth`. */
  amounts: Record<MonthKey, number>;
  /** Valor diferente em um único mês (ex.: a conta de luz que veio mais alta). */
  overrides: Record<MonthKey, number>;
}

/** Compra parcelada: uma parcela por mês, a partir de `startMonth`. */
export interface InstallmentExpense extends BaseExpense {
  kind: "installment";
  /** Valor de cada parcela. */
  amount: number;
  /** Quantidade total de parcelas. */
  installments: number;
}

/** Gasto de um mês só (`startMonth`): não se repete nem tem parcelas. */
export interface SingleExpense extends BaseExpense {
  kind: "single";
  amount: number;
}

export type Expense = FixedExpense | InstallmentExpense | SingleExpense;

export type ExpenseKind = Expense["kind"];

/** Um gasto visto em um mês específico. */
export interface Occurrence {
  expense: Expense;
  month: MonthKey;
  amount: number;
  paid: boolean;
  /** Número da parcela neste mês (ex.: 3 de 10); `null` fora dos parcelados. */
  installmentNumber: number | null;
}

export interface MonthSummary {
  month: MonthKey;
  fixed: Occurrence[];
  installments: Occurrence[];
  singles: Occurrence[];
  fixedTotal: number;
  installmentTotal: number;
  singleTotal: number;
  total: number;
  paidTotal: number;
  remainingTotal: number;
}

export interface ForecastMonth extends MonthSummary {
  /** Parcelados que têm neste mês a última parcela. */
  ending: Occurrence[];
}

export interface Insights {
  /** Soma das parcelas ainda não pagas, do mês atual em diante. */
  openTotal: number;
  /** Compras parceladas com parcela do mês atual em diante. */
  openCount: number;
  /** A próxima vez que alguma compra acaba e o gasto mensal alivia. */
  nextRelief: { month: MonthKey; amount: number; names: string[] } | null;
  /** Primeiro mês sem nenhuma parcela. */
  freeFrom: MonthKey | null;
}

/** Uma compra parcelada desenhada sobre a janela de meses do gráfico. */
export interface TimelineRow {
  id: string;
  name: string;
  amount: number;
  /** Posições (0 = primeiro mês da janela) do primeiro e do último mês visíveis. */
  startIndex: number;
  endIndex: number;
  /** Continua depois do fim da janela. */
  continues: boolean;
  lastMonth: MonthKey;
  /** Parcelas do primeiro mês da janela (ou do início, se for futuro) até o fim. */
  remaining: number;
  installments: number;
}

export interface BreakdownItem {
  id: string;
  name: string;
  amount: number;
  /** `null` no item que agrupa o restante. */
  kind: ExpenseKind | null;
  /** Fração do total do mês, de 0 a 1. */
  share: number;
}
