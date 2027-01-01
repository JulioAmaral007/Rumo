/** Nomes e textos das ilhas do mapa do patrimônio. */
import type { IslandId } from "@/types/investment-map";

/** No mapa. */
export const ISLAND_NAMES: Record<IslandId, string> = {
  reserve: "Reserva",
  stock: "Ações",
  fii: "Fundos",
  international: "Internacionais",
  gold: "Ouro",
  crypto: "Cripto",
  treasury: "Tesouro",
};

const monthsFormat = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });

/** "1,3 mês", "7 meses". */
export function formatMonths(months: number): string {
  return `${monthsFormat.format(months)} ${months < 2 ? "mês" : "meses"}`;
}
