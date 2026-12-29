/** Os números do topo de Investimentos: quanto há, quanto rendeu e quanto pagou, sempre os de hoje. */
import { round2 } from "@/lib/utils";
import type { Asset, AssetSummary, DividendPayment } from "@/types/asset";
import type { PortfolioFigures } from "@/types/portfolio-analysis";

import { getPerformance } from "./asset-performance.service";
import { summarizeDividends } from "./asset.service";

interface FiguresInput {
  assets: Asset[];
  summary: AssetSummary;
  /** A reserva de hoje, estimada pelo CDI. */
  savings: number;
  payments: DividendPayment[];
  cdiRate: number;
  today: string;
}

/**
 * O investido conta a reserva pelo saldo de hoje: só se anota quanto há nela, não quanto entrou, e por isso o lucro é só o
 * dos ativos. Ele soma também as vendas e os proventos já recebidos.
 */
export function getPortfolioFigures(input: FiguresInput): PortfolioFigures {
  const { assets, summary, savings, payments, cdiRate, today } = input;
  const performance = getPerformance(assets, summary, payments, cdiRate, today);

  return {
    netWorth: round2(summary.value + savings),
    invested: round2(summary.invested + savings),
    profit: performance.totalGain,
    capitalGain: round2(performance.totalGain - performance.dividends),
    dividends: performance.dividends,
    yearDividends: summarizeDividends(payments, today.slice(0, 7)).historyReceived,
    returnShare: performance.totalShare,
    annualReturn: performance.annualReturn,
  };
}
