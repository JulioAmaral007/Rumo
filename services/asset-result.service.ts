/** O resultado de cada ativo, com os proventos e as vendas, e o que ele tem de mais importante a dizer. */
import { round2 } from "@/lib/utils";
import type { Asset, AssetPosition, AssetSummary, DividendPayment } from "@/types/asset";
import type { AssetResultInsight, AssetResultRef, AssetResults, ResultTotal } from "@/types/portfolio-analysis";

import { getCashFlows } from "./asset-performance.service";

/** A partir de quanto do resultado um ativo sozinho "explica" a queda (ou o ganho). */
const DOMINANT_SHARE = 0.5;

const sumOf = (amounts: number[]) => amounts.reduce((sum, amount) => sum + amount, 0);

/** Um ou mais ativos somados. Arredonda só no fim, para a soma dos ativos bater com o lucro total da carteira. */
function getResult(assets: Asset[], value: number, payments: DividendPayment[]): ResultTotal {
  const flows = getCashFlows(assets).map((flow) => flow.amount);
  const bought = -sumOf(flows.filter((amount) => amount < 0));
  const capitalGain = value + sumOf(flows);
  // Os mesmos proventos do lucro total: só os já recebidos.
  const dividends = sumOf(payments.filter((payment) => !payment.upcoming && payment.month !== null).map(({ amount }) => amount));
  const total = capitalGain + dividends;
  return {
    bought: round2(bought),
    capitalGain: round2(capitalGain),
    dividends: round2(dividends),
    total: round2(total),
    share: bought > 0 ? total / bought : 0,
  };
}

/** Cada ativo desde a primeira compra, os vendidos também. Sem preço atual, a posição conta pelo que custou. */
export function getAssetResults(summary: AssetSummary, payments: DividendPayment[]): AssetResults {
  const byAsset = new Map<string, DividendPayment[]>();
  for (const payment of payments) byAsset.set(payment.assetId, [...(byAsset.get(payment.assetId) ?? []), payment]);
  const paymentsOf = (assets: Asset[]) => assets.flatMap((asset) => byAsset.get(asset.id) ?? []);

  const positions = summary.groups.flatMap((group) => group.positions);
  const open = positions.map((position) => position.asset);
  return {
    byId: new Map([
      ...positions.map(({ asset, value }) => [asset.id, getResult([asset], value, paymentsOf([asset]))] as const),
      ...summary.closed.map((asset) => [asset.id, getResult([asset], 0, paymentsOf([asset]))] as const),
    ]),
    open: getResult(open, summary.value, paymentsOf(open)),
    closed: getResult(summary.closed, 0, paymentsOf(summary.closed)),
  };
}

/**
 * Só as posições com preço atual entram: sem preço, o resultado é zero por falta de informação, não por empate.
 * `dominant` é o ativo que sozinho passa de metade do resultado total, quando há outros puxando para o mesmo lado.
 */
export function getAssetResultInsight(summary: AssetSummary, results: AssetResults): AssetResultInsight {
  const toRef = ({ asset }: AssetPosition): AssetResultRef => ({
    ticker: asset.ticker,
    assetClass: asset.assetClass,
    gain: results.byId.get(asset.id)?.total ?? 0,
  });
  const priced = summary.groups
    .flatMap((group) => group.positions)
    .filter((position) => position.priceSource !== "cost")
    .map(toRef);
  const total = round2(sumOf(priced.map(({ gain }) => gain)));
  const above = priced.filter(({ gain }) => gain > 0);
  const below = priced.filter(({ gain }) => gain < 0);
  const direction = total < 0 ? "down" : total > 0 ? "up" : "even";

  const pullers = direction === "down" ? below : direction === "up" ? above : [];
  const biggest = pullers.reduce<AssetResultRef | null>(
    (top, item) => (!top || Math.abs(item.gain) > Math.abs(top.gain) ? item : top),
    null
  );
  // Um ativo maior que o resultado inteiro (porque os do outro lado o compensam) não "explica metade" de nada.
  const size = biggest ? Math.abs(biggest.gain) : 0;
  const isDominant = pullers.length > 1 && size > Math.abs(total) * DOMINANT_SHARE && size <= Math.abs(total);

  return {
    direction,
    total,
    priced: priced.length,
    above: above.length,
    below: below.length,
    dominant: isDominant ? biggest : null,
    onlyAbove: above.length === 1 ? above[0] : null,
    onlyBelow: below.length === 1 ? below[0] : null,
  };
}
