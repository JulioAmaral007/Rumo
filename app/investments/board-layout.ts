import type { BoardLayouts } from "@/lib/board";

/**
 * A disposição em cada tamanho de tela (ver `lib/board.ts`). Segue o design: o título e o mês; o mapa do patrimônio ao
 * lado do próximo aporte; os limites ao lado do card escuro do dinheiro trabalhando; o patrimônio mês a mês, a tabela de
 * ativos e o "Viver de renda", de largura inteira.
 * - celular e tablet: uma coluna, na ordem de uso.
 * Sem um card (sem ativos, sem dinheiro guardado), a disposição se refaz sem ele.
 */
const STACK = ["head", "hero", "next", "limits", "work", "growth", "assets", "freedom"];

const WIDE = [
  "head:12",
  "hero:8 next:4",
  "limits:6 work:6",
  "growth:12",
  "assets:12",
  "freedom:12",
];

export const INVESTMENTS_BOARD: BoardLayouts = {
  phone: STACK,
  tablet: STACK.map((name) => `${name}:2`),
  laptop: WIDE,
  wide: WIDE,
};
