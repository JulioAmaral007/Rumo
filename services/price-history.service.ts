/**
 * Os preços dos ativos, guardados uma vez por dia. Guarda-se o preço, e não o total da carteira, para uma compra
 * corrigida ou anotada depois acertar também os dias que já passaram.
 */
import * as priceHistoryRepository from "@/repositories/price-history.repository";
import type { RecordPricesInput } from "@/schemas/price-history.schema";
import type { Asset, AssetSummary, DividendPayment } from "@/types/asset";
import type { DayPrices, PriceHistory } from "@/types/price-history";

import { getCashFlows, getReceivedDividends } from "./asset-performance.service";
import { getHolding } from "./asset.service";

/** O preço de hoje de cada posição. O que só tem o preço médio fica de fora: não é um preço de mercado. */
export function getMarketPrices(summary: AssetSummary): DayPrices {
  return Object.fromEntries(
    summary.groups
      .flatMap((group) => group.positions)
      .filter((position) => position.priceSource !== "cost" && position.price > 0)
      .map((position) => [position.asset.ticker, position.price])
  );
}

/**
 * Os preços a gravar no dia, ou `null` se não há nada novo. Um ativo que ficou sem cotação agora mantém o preço que já
 * tinha no dia.
 */
export function mergeDayPrices(history: PriceHistory, date: string, prices: DayPrices): DayPrices | null {
  const saved = history[date] ?? {};
  const hasNews = Object.entries(prices).some(([ticker, price]) => saved[ticker] !== price);
  return hasNews ? { ...saved, ...prices } : null;
}

export async function recordPrices({ date, prices }: RecordPricesInput): Promise<void> {
  const history = priceHistoryRepository.readPriceHistory();
  const merged = history && mergeDayPrices(history, date, prices);
  if (merged) await priceHistoryRepository.savePrices(date, merged);
}

export interface GainPoint {
  date: string;
  gain: number;
}

/**
 * O resultado dos ativos em cada dia guardado antes de hoje, na mesma conta de `getPerformance`: o que valiam, mais as
 * vendas e os proventos até ali, menos as compras. Sem preço no dia, vale o último guardado e, sem nenhum, o custo.
 */
export function getGainHistory(
  assets: Asset[],
  payments: DividendPayment[],
  history: PriceHistory,
  today: string
): GainPoint[] {
  const flows = [...getCashFlows(assets), ...getReceivedDividends(payments, today)];
  const firstDate = assets.flatMap((asset) => asset.operations.map((operation) => operation.date)).sort()[0];
  if (!firstDate) return [];

  const known: DayPrices = {};
  return Object.keys(history)
    .sort()
    .filter((date) => date < today)
    .flatMap((date) => {
      Object.assign(known, history[date]);
      if (date < firstDate) return [];
      const value = assets.reduce((sum, asset) => {
        const { quantity, cost } = getHolding(asset.operations, date);
        const price = known[asset.ticker];
        return sum + (price === undefined ? cost : quantity * price);
      }, 0);
      const cash = flows.filter((flow) => flow.date <= date).reduce((sum, flow) => sum + flow.amount, 0);
      return [{ date, gain: value + cash }];
    });
}
