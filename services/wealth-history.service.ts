/**
 * O patrimônio mês a mês, no que o app consegue saber do passado: os ativos pelo que custaram no fim do mês (as
 * operações são datadas, a cotação de antes não é guardada) e a reserva estimada pelo CDI. Mostra quanto se juntou, não
 * quanto valia.
 */
import { monthsBetween, shiftMonth } from "@/lib/month";
import { round2 } from "@/lib/utils";
import type { Asset, AssetClass } from "@/types/asset";
import type { Portfolio } from "@/types/investment";
import type { MonthKey } from "@/types/month";
import type { WealthFilter, WealthGrowth, WealthPoint } from "@/types/portfolio-analysis";

import { getHolding } from "./asset.service";
import { summarizePortfolio } from "./investment.service";

/** Os `count` meses que terminam em `month`. */
export function getWealthHistory(assets: Asset[], portfolio: Portfolio, month: MonthKey, count: number): WealthPoint[] {
  return Array.from({ length: count }, (_, index) => {
    const key = shiftMonth(month, index - count + 1);
    // "2026-11-31" não existe, mas compara certo com as datas "YYYY-MM-DD" (o texto vai até o fim do mês).
    const endOfMonth = `${key}-31`;
    const classes: WealthPoint["classes"] = {};
    for (const asset of assets) {
      const { cost } = getHolding(asset.operations, endOfMonth);
      if (cost > 0) classes[asset.assetClass] = round2((classes[asset.assetClass] ?? 0) + cost);
    }
    const assetsAtCost = round2(Object.values(classes).reduce((sum, cost) => sum + cost, 0));
    const reserve = summarizePortfolio(portfolio, key).total;
    return { month: key, assetsAtCost, classes, reserve, total: round2(assetsAtCost + reserve) };
  });
}

/** Quanto um tipo valia no mês: uma classe, pelo custo, ou a reserva. */
export function getKindValue(point: WealthPoint, kind: AssetClass | "reserve"): number {
  return kind === "reserve" ? point.reserve : (point.classes[kind] ?? 0);
}

/** Só o que é do tipo escolhido, para a mesma conta valer para uma classe ou para a reserva. */
export function filterWealth(
  assets: Asset[],
  portfolio: Portfolio,
  filter: WealthFilter
): { assets: Asset[]; portfolio: Portfolio } {
  if (filter === "all") return { assets, portfolio };
  if (filter === "reserve") return { assets: [], portfolio };
  return { assets: assets.filter((asset) => asset.assetClass === filter), portfolio: { ...portfolio, items: [] } };
}

/** Além disto os meses ficam finos demais para ler. */
const MAX_MONTHS = 60;

/** Quantos meses há da primeira compra ou do primeiro saldo até `month`, os dois contados; 0 sem nada até ali. */
export function countWealthMonths(assets: Asset[], portfolio: Portfolio, month: MonthKey): number {
  const first = [
    ...assets.flatMap((asset) => asset.operations.map((operation) => operation.date.slice(0, 7))),
    ...portfolio.items.flatMap((item) => Object.keys(item.balances)),
  ].sort()[0];
  if (!first || first > month) return 0;
  return Math.min(monthsBetween(first, month) + 1, MAX_MONTHS);
}

/** Pelo menos tantos meses no gráfico, mesmo para quem começou há pouco: poucas barras soltas parecem vazias. */
const MIN_MONTHS = 6;

/** Sem os meses de antes do primeiro valor. Vazio quando não há nada em nenhum. */
export function trimWealthHistory(history: WealthPoint[]): WealthPoint[] {
  const first = history.findIndex(({ total }) => total > 0);
  return first === -1 ? [] : history.slice(Math.max(0, Math.min(first, history.length - MIN_MONTHS)));
}

/**
 * Quanto se juntou no período. A reserva só existe a partir do primeiro saldo informado: se ele cai no meio do período,
 * a conta começa nesse mês, porque o saldo que já havia não foi juntado de uma vez.
 */
export function getWealthGrowth(history: WealthPoint[]): WealthGrowth {
  const firstValue = history.findIndex(({ total }) => total > 0);
  const firstReserve = history.findIndex(({ reserve }) => reserve > 0);
  const reserveStart = firstReserve > 0 ? history[firstReserve].month : null;
  const from = history[Math.max(firstValue, firstReserve)];
  const last = history.at(-1);
  if (!from || !last || from === last) return { from: null, amount: 0, reserveStart };
  return { from: from.month, amount: round2(last.total - from.total), reserveStart };
}
