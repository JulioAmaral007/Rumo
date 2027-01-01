import type { BoardLayouts } from "@/lib/board";

/**
 * O que vem depois do mapa do patrimônio, em cada tamanho de tela (ver `lib/board.ts`): o patrimônio mês a mês, de
 * largura inteira, o dinheiro trabalhando ao lado dos ativos e o "Viver de renda", de largura inteira. No celular e no tablet, uma coluna. O mapa e o mês ficam fora da
 * prancha: eles são o topo da página, de uma borda à outra da janela.
 */
const STACK = ["growth", "work", "assets", "freedom"];

const WIDE = ["growth:12", "work:4 assets:8", "freedom:12"];

export const INVESTMENTS_BOARD: BoardLayouts = {
  phone: STACK,
  tablet: STACK.map((name) => `${name}:2`),
  laptop: WIDE,
  wide: WIDE,
};
