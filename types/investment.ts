import type { z } from "zod";

import type { portfolioSchema } from "@/schemas/investment.schema";
import type { MonthKey } from "@/types/month";

export type Portfolio = z.infer<typeof portfolioSchema>;

export type Investment = Portfolio["items"][number];

/** Um valor guardado antes e depois de um depósito; `previous` é `null` quando ele nasce com o depósito. */
export interface SavingsChange {
  previous: Investment | null;
  next: Investment;
}

/** Um valor guardado visto num mês. */
export interface Position {
  investment: Investment;
  /** Quanto há no começo do mês (estimado a partir do último valor informado). */
  balance: number;
  /** Quanto rende no mês, bruto. */
  monthYield: number;
}

export interface PortfolioSummary {
  month: MonthKey;
  positions: Position[];
  total: number;
  monthYield: number;
  /** O rendimento do mês já sem o imposto de renda. */
  netMonthYield: number;
  /** O primeiro mês com algum valor guardado; `null` sem nenhum. */
  firstMonth: MonthKey | null;
}

/** Um valor em reais e o trabalho que daria o mesmo. */
export interface WorkAmount {
  amount: number;
  minutes: number;
  /** Em dias de jornada, com fração. */
  days: number;
}

/** O que o dinheiro rende no mês, no total e por origem. */
export interface WorkEquivalent extends WorkAmount {
  /** Rendimento do guardado, sem o IR (estimado). */
  netYield: WorkAmount;
  /** Proventos do mês: recebidos e a receber. */
  dividends: WorkAmount;
}

/** Um mês da projeção: o que rendeu do começo dela até o fim deste mês. */
export interface YieldPoint {
  month: MonthKey;
  accumulatedYield: number;
  netAccumulatedYield: number;
  /** Quanto há no fim do mês. */
  total: number;
}
