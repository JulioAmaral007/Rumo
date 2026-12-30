/** Os tipos de investimento nos filtros da evolução e da rosca: nome curto, cor e como entram numa frase. */
import type { AssetClass } from "@/types/asset";
import type { MixSlice } from "@/types/portfolio-analysis";

import { CLASS_INFO } from "./asset-format";

export type Kind = AssetClass | "reserve";

/** Uma linha do gráfico da evolução: a de um tipo ou a do total. */
export type LineId = Kind | "total";

/** O nome curto cabe na legenda e no seletor do celular. */
export const KIND_LABELS: Record<Kind, string> = {
  reserve: "Reserva",
  stock: "Ações",
  fii: "FIIs",
  etf: "ETFs",
  treasury: "Tesouro",
  crypto: "Cripto",
  international: CLASS_INFO.international.short,
};

/** "Mais da metade está …", "Você juntou mais R$ 10,00 …". */
export const KIND_PLACES: Record<Kind, string> = {
  reserve: "na reserva",
  stock: "em ações",
  fii: "em FIIs",
  etf: "em ETFs",
  treasury: "no Tesouro",
  crypto: "em cripto",
  international: "em internacionais",
};

export function getKindOptions<T extends Kind>(kinds: readonly T[]): { value: T | "all"; label: string }[] {
  return [{ value: "all", label: "Todos os tipos" }, ...kinds.map((kind) => ({ value: kind, label: KIND_LABELS[kind] }))];
}

/** A cor da linha de um tipo no gráfico da evolução: as da rosca e do mapa são claras demais para um traço fino. */
export const getKindLineColor = (kind: Kind) => `var(--kind-${kind})`;

/** Quanto da cor da classe sobra no último ativo dela: abaixo disto ela some sobre o lima. */
const LAST_SHADE = 35;

/**
 * Por tipo, a cor da classe. Dentro de um tipo, todos são da mesma classe: a cor vai do tom dela, no maior, para um
 * claro, no menor, e a ordem da legenda é a mesma.
 */
export function getSliceColor({ kind, ticker }: MixSlice, index: number, count: number): string {
  if (kind === "rest") return "var(--slice-rest)";
  if (ticker === null) return `var(--asset-${kind})`;
  const shade = count > 1 ? 100 - ((100 - LAST_SHADE) * index) / (count - 1) : 100;
  return `color-mix(in oklab, var(--asset-${kind}) ${shade.toFixed(0)}%, var(--on-ink))`;
}
