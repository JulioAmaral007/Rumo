import type { BoardLayouts } from "@/lib/board";

/**
 * A disposição em cada tamanho de tela (ver `lib/board.ts`). Segue o design: o título e o mês; o mapa do patrimônio ao
 * lado da rosca da carteira; a evolução, de largura inteira; o dinheiro trabalhando ao lado dos ativos, do mesmo tamanho do par de cima; e o "Viver de renda", de largura inteira.
 * - celular e tablet: uma coluna, na ordem de uso.
 * Sem um card (sem ativos, sem dinheiro guardado), a disposição se refaz sem ele.
 */
const STACK = ["head", "hero", "mix", "growth", "work", "assets", "freedom"];

const WIDE = [
  "head:12",
  "hero:8 mix:4",
  "growth:12",
  "work:4 assets:8",
  "freedom:12",
];

export const INVESTMENTS_BOARD: BoardLayouts = {
  phone: STACK,
  tablet: STACK.map((name) => `${name}:2`),
  laptop: WIDE,
  wide: WIDE,
};
