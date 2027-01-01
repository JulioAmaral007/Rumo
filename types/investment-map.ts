/** Uma ilha do mapa do patrimônio: a reserva ou um grupo de ativos (o ouro fica separado dos internacionais). */
export type IslandId = "reserve" | "stock" | "fii" | "international" | "gold" | "crypto" | "treasury";

/** Um pedaço de terra da ilha: um ativo. A reserva é um pedaço só. */
export interface IslandAsset {
  id: string;
  /** O código do ativo; `null` na reserva. */
  ticker: string | null;
  value: number;
}

export interface Island {
  id: IslandId;
  value: number;
  /** Sobre o patrimônio todo (0,3 = 30%). */
  share: number;
  /** Do maior para o menor. */
  assets: IslandAsset[];
}
