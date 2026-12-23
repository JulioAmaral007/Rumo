/** O que o resultado dos ativos tem de mais importante a dizer: o título da tabela de "Ativos". */
import { round2 } from "@/lib/utils";
import type { AssetPosition, AssetSummary } from "@/types/asset";
import type { AssetResultInsight } from "@/types/portfolio-analysis";

/** A partir de quanto do resultado um ativo sozinho "explica" a queda (ou o ganho). */
const DOMINANT_SHARE = 0.5;

/**
 * Só as posições com preço atual entram: sem preço, o resultado é zero por falta de informação, não por empate.
 * `dominant` é o ativo que sozinho passa de metade do resultado total, quando há outros puxando para o mesmo lado.
 */
export function getAssetResultInsight(summary: AssetSummary): AssetResultInsight {
  const priced = summary.groups.flatMap((group) => group.positions).filter((position) => position.priceSource !== "cost");
  const total = round2(priced.reduce((sum, position) => sum + position.gain, 0));
  const above = priced.filter((position) => position.gain > 0);
  const below = priced.filter((position) => position.gain < 0);
  const direction = total < 0 ? "down" : total > 0 ? "up" : "even";

  const pullers = direction === "down" ? below : direction === "up" ? above : [];
  const biggest = pullers.reduce<AssetPosition | null>(
    (top, position) => (!top || Math.abs(position.gain) > Math.abs(top.gain) ? position : top),
    null
  );
  // Um ativo maior que o resultado inteiro (porque os do outro lado o compensam) não "explica metade" de nada.
  const size = biggest ? Math.abs(biggest.gain) : 0;
  const isDominant = pullers.length > 1 && size > Math.abs(total) * DOMINANT_SHARE && size <= Math.abs(total);
  const toRef = ({ asset, gain }: AssetPosition) => ({ ticker: asset.ticker, assetClass: asset.assetClass, gain });

  return {
    direction,
    total,
    priced: priced.length,
    above: above.length,
    below: below.length,
    dominant: isDominant && biggest ? toRef(biggest) : null,
    onlyAbove: above.length === 1 ? toRef(above[0]) : null,
    onlyBelow: below.length === 1 ? toRef(below[0]) : null,
  };
}
