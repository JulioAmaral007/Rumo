/** O mapa do patrimônio: as ilhas de hoje e como elas ficam com um aporte que ainda não foi feito. Nada é guardado. */
import { round2 } from "@/lib/utils";
import type { AssetPosition, AssetSummary } from "@/types/asset";
import type { Island, IslandAsset, IslandId } from "@/types/investment-map";

import { ALLOCATION_LIMITS, isGoldTicker } from "./asset.service";
import { RESERVE_FLOOR_MONTHS } from "./overview.service";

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

/** As ilhas com `amount` a mais numa delas, dividido entre os ativos dela na proporção de hoje. A ordem não muda. */
export function addContribution(islands: Island[], target: IslandId, amount: number): Island[] {
  if (amount <= 0) return islands;
  return withShares(
    islands.map((island) => {
      if (island.id !== target || island.value <= 0) return island;
      const factor = (island.value + amount) / island.value;
      return {
        ...island,
        value: round2(island.value + amount),
        assets: island.assets.map((asset) => ({ ...asset, value: round2(asset.value * factor) })),
      };
    })
  );
}

const CENTS_TOLERANCE = 1e-6;
const ceilCents = (value: number) => Math.max(Math.ceil(value * 100 - CENTS_TOLERANCE) / 100, 0);

/** Quanto aportar nos internacionais para chegarem ao piso escolhido; 0 se já chegaram ou se não há nenhum. */
export function getInternationalGap(islands: Island[]): number {
  const island = islands.find((item) => item.id === "international");
  if (!island) return 0;
  const limit = ALLOCATION_LIMITS.international;
  // O aporte também aumenta o total: `(value + x) / (total + x) = limit`.
  return ceilCents((limit * sumValues(islands) - island.value) / (1 - limit));
}

/**
 * Para onde o mapa aponta ao abrir: o piso que falta cumprir (internacionais, depois a reserva) ou a maior ilha.
 * `monthlyCost`: as contas de um mês, a mesma base da reserva no painel; 0 sem contas.
 */
export function getSuggestedIsland(islands: Island[], monthlyCost: number): IslandId | null {
  if (getInternationalGap(islands) > 0) return "international";
  const reserve = islands.find((island) => island.id === "reserve");
  if (reserve && reserve.value < RESERVE_FLOOR_MONTHS * monthlyCost) return "reserve";
  return islands[0]?.id ?? null;
}

const ROUND_CONTRIBUTIONS = [500, 1000, 2000];
const MAX_CONTRIBUTIONS = 3;
/** Uma média menor que isto não vale um botão. */
const MIN_CONTRIBUTION = 50;

/**
 * Os aportes a experimentar, em reais inteiros: o que falta para o piso dos internacionais, a média de aporte de quem
 * tem uma e valores redondos.
 */
export function getContributionOptions(islands: Island[], averageContribution: number): number[] {
  const missing = Math.ceil(getInternationalGap(islands));
  const average = Math.round(averageContribution);
  const personal = [missing, average].filter((amount) => amount >= MIN_CONTRIBUTION);
  const options = new Set([...personal, ...ROUND_CONTRIBUTIONS]);
  return [...options].slice(0, MAX_CONTRIBUTIONS).sort((a, b) => a - b);
}

const ROUND_PACES = [250, 500, 1000];

/** Os aportes por mês a comparar em "Viver de renda": o ritmo de hoje e valores redondos. */
export function getPaceOptions(averageContribution: number): number[] {
  return [...new Set([averageContribution, ...ROUND_PACES])].sort((a, b) => a - b);
}
