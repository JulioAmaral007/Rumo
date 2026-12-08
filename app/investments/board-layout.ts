import type { BoardLayouts } from "@/lib/board";

/**
 * A disposição em cada tamanho de tela (ver `lib/board.ts` e o `BOARD` do painel). No notebook segue o design da
 * página: o título e o mês, o patrimônio ao lado do card escuro do dinheiro trabalhando, os quatro números do mês,
 * ativos ao lado dos proventos e, embaixo, limites, aportes e a reserva em 12 meses. Os cards de baixo têm a altura do
 * próprio conteúdo (`self-start`): a lista de ativos e a de proventos crescem com a carteira.
 * - celular: uma coluna, na ordem de uso. Tablet: duas colunas, com ativos de largura inteira.
 * - tela larga: a mesma estrutura do notebook, só um pouco mais esticada. Nada de colunas lado a lado com alturas
 *   muito diferentes: sobrariam vãos.
 * Sem um card (sem ativos, sem dinheiro guardado), a disposição se refaz sem ele.
 */
export const INVESTMENTS_BOARD: BoardLayouts = {
  phone: ["head", "hero", "work", "stats", "assets", "div", "limits", "contrib", "yield"],
  tablet: ["head:2", "hero:2", "work:2", "stats:2", "assets:2", "div limits", "contrib yield"],
  laptop: ["head:12", "hero:8 work:4", "stats:12", "assets:8 div:4", "limits:4 contrib:4 yield:4"],
  wide: ["head:12", "hero:8 work:4", "stats:12", "assets:8 div:4", "limits:4 contrib:4 yield:4"],
};
