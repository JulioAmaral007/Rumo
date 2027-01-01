/** Nomes e textos das ilhas do mapa do patrimônio. */
import type { IslandId } from "@/types/investment-map";

interface IslandInfo {
  /** No mapa. */
  short: string;
  /** Para o leitor de tela. */
  name: string;
  /** "A caminho …". */
  place: string;
}

export const ISLAND_INFO: Record<IslandId, IslandInfo> = {
  reserve: { short: "Reserva", name: "Reserva de emergência", place: "da reserva" },
  stock: { short: "Ações", name: "Ações", place: "de ações" },
  fii: { short: "Fundos", name: "Fundos imobiliários", place: "de fundos" },
  international: { short: "Internacionais", name: "Internacionais", place: "de internacionais" },
  gold: { short: "Ouro", name: "Ouro", place: "do ouro" },
  crypto: { short: "Cripto", name: "Cripto", place: "de cripto" },
  treasury: { short: "Tesouro", name: "Tesouro", place: "do Tesouro" },
};

const monthsFormat = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });

/** "1,3 mês", "7 meses". */
export function formatMonths(months: number): string {
  return `${monthsFormat.format(months)} ${months < 2 ? "mês" : "meses"}`;
}
