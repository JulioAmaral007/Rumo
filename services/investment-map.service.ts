/** O mapa do patrimônio: as ilhas de hoje. Nada é guardado. */
import { round2 } from "@/lib/utils";
import type { AssetPosition, AssetSummary } from "@/types/asset";
import type { Island, IslandAsset, IslandId } from "@/types/investment-map";

import { isGoldTicker } from "./asset.service";

/** Ouro à parte, porque fica fora do piso dos internacionais; os outros ETFs contam como internacionais, como nos limites. */
function islandOf({ asset }: AssetPosition): IslandId {
  if (asset.assetClass === "etf" || asset.assetClass === "international") {
    return isGoldTicker(asset.ticker) ? "gold" : "international";
  }
  return asset.assetClass;
}

const sumValues = (items: readonly { value: number }[]) => round2(items.reduce((sum, item) => sum + item.value, 0));

function withShares(islands: Omit<Island, "share">[]): Island[] {
  const total = sumValues(islands);
  return islands.map((island) => ({ ...island, share: total > 0 ? island.value / total : 0 }));
}

/** Da maior ilha para a menor; só as que têm algum valor. */
export function getIslands(summary: AssetSummary, savings: number): Island[] {
  const byIsland = new Map<IslandId, IslandAsset[]>();
  if (savings > 0) byIsland.set("reserve", [{ id: "reserve", ticker: null, value: savings }]);
  for (const position of summary.groups.flatMap((group) => group.positions)) {
    if (position.value <= 0) continue;
    const id = islandOf(position);
    const { asset, value } = position;
    byIsland.set(id, [...(byIsland.get(id) ?? []), { id: asset.id, ticker: asset.ticker, value }]);
  }
  const islands = [...byIsland].map(([id, assets]) => ({
    id,
    value: sumValues(assets),
    assets: assets.sort((a, b) => b.value - a.value),
  }));
  return withShares(islands.sort((a, b) => b.value - a.value));
}

const ROUND_PACES = [250, 500, 1000];

/** Os aportes por mês a comparar em "Viver de renda": o ritmo de hoje e valores redondos. */
export function getPaceOptions(averageContribution: number): number[] {
  return [...new Set([averageContribution, ...ROUND_PACES])].sort((a, b) => a - b);
}
