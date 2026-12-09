/**
 * O patrimônio mês a mês, no que o app consegue saber do passado: os ativos pelo que custaram no fim do mês (as
 * operações são datadas, a cotação de antes não é guardada) e a reserva estimada pelo CDI. Mostra quanto se juntou, não
 * quanto valia.
 */
import { shiftMonth } from "@/lib/month";
import { round2 } from "@/lib/utils";
import type { Asset } from "@/types/asset";
import type { Portfolio } from "@/types/investment";
import type { MonthKey } from "@/types/month";
import type { WealthPoint } from "@/types/portfolio-analysis";

import { getHolding } from "./asset.service";
import { summarizePortfolio } from "./investment.service";

/** Os `count` meses que terminam em `month`. */
export function getWealthHistory(assets: Asset[], portfolio: Portfolio, month: MonthKey, count: number): WealthPoint[] {
  return Array.from({ length: count }, (_, index) => {
    const key = shiftMonth(month, index - count + 1);
    // "2026-11-31" não existe, mas compara certo com as datas "YYYY-MM-DD" (o texto vai até o fim do mês).
    const endOfMonth = `${key}-31`;
    const assetsAtCost = round2(assets.reduce((sum, asset) => sum + getHolding(asset.operations, endOfMonth).cost, 0));
    const reserve = summarizePortfolio(portfolio, key).total;
    return { month: key, assetsAtCost, reserve, total: round2(assetsAtCost + reserve) };
  });
}
