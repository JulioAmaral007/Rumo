import type { z } from "zod";

import type { portfolioSchema } from "@/schemas/investment.schema";
import type { MonthKey } from "@/types/month";

export type Portfolio = z.infer<typeof portfolioSchema>;

export type Investment = Portfolio["items"][number];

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

/** Um mês da projeção: o que rendeu do começo dela até o fim deste mês. */
export interface YieldPoint {
  month: MonthKey;
  accumulatedYield: number;
  netAccumulatedYield: number;
  /** Quanto há no fim do mês. */
  total: number;
}
