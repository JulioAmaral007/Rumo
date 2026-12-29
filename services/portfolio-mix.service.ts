/** Onde o patrimônio está: as fatias da rosca, por tipo ou, dentro de um tipo, por ativo. */
import { round2 } from "@/lib/utils";
import type { AssetClass, AssetSummary } from "@/types/asset";
import type { MixSlice } from "@/types/portfolio-analysis";

/** Fatias demais não se leem: as menores viram uma só. */
export const MAX_SLICES = 8;

type Piece = Omit<MixSlice, "share">;

function toSlices(pieces: Piece[]): MixSlice[] {
  const sorted = pieces.filter((piece) => piece.value > 0).sort((a, b) => b.value - a.value);
  const total = sorted.reduce((sum, piece) => sum + piece.value, 0);
  const kept = sorted.length > MAX_SLICES ? sorted.slice(0, MAX_SLICES - 1) : sorted;
  const rest = sorted.slice(kept.length);
  const all: Piece[] =
    rest.length > 0
      ? [...kept, { id: "rest", kind: "rest", ticker: null, count: rest.length, value: round2(rest.reduce((sum, piece) => sum + piece.value, 0)) }]
      : kept;
  return all.map((piece) => ({ ...piece, share: piece.value / total }));
}

/** Da maior fatia para a menor. A reserva é um tipo como os outros, na visão de todos. */
export function getMixSlices(summary: AssetSummary, savings: number, filter: AssetClass | "all"): MixSlice[] {
  if (filter === "all") {
    return toSlices([
      { id: "reserve", kind: "reserve", ticker: null, count: 1, value: savings },
      ...summary.groups.map<Piece>(({ assetClass, value, positions }) => ({
        id: assetClass,
        kind: assetClass,
        ticker: null,
        count: positions.length,
        value,
      })),
    ]);
  }
  const positions = summary.groups.find((group) => group.assetClass === filter)?.positions ?? [];
  return toSlices(
    positions.map(({ asset, value }) => ({ id: asset.id, kind: asset.assetClass, ticker: asset.ticker, count: 1, value }))
  );
}
