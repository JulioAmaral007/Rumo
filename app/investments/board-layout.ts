import type { BoardLayouts } from "@/lib/board";

/**
 * A disposição em cada tamanho de tela (ver `lib/board.ts` e o `BOARD` do painel). No notebook segue o design da
 * página: o título e o mês, o patrimônio ao lado do card escuro do dinheiro trabalhando, a faixa de números (valem hoje,
 * próximo aporte e contra o CDI, que vivem na mesma área), ativos ao lado dos proventos e, embaixo, limites, aportes e a
 * evolução. Os cards de baixo têm a altura do próprio conteúdo (`self-start`): a lista de ativos e a de proventos
 * crescem com a carteira.
 * - celular: uma coluna, na ordem de uso. Tablet: duas colunas, com ativos de largura inteira.
 * - tela larga: a mesma estrutura do notebook, só um pouco mais esticada. Nada de colunas lado a lado com alturas
 *   muito diferentes: sobrariam vãos.
 * Sem um card (sem ativos, sem dinheiro guardado), a disposição se refaz sem ele.
 */
export const INVESTMENTS_BOARD: BoardLayouts = {
  phone: ["head", "hero", "work", "stats", "assets", "div", "limits", "freedom", "evolution", "suggestions", "ceiling"],
  tablet: [
    "head:2",
    "hero:2",
    "work:2",
    "stats:2",
    "assets:2",
    "div limits",
    "freedom evolution",
    "suggestions:2",
    "ceiling:2",
  ],
  laptop: [
    "head:12",
    "hero:8 work:4",
    "stats:12",
    "assets:8 div:4",
    "limits:4 freedom:4 evolution:4",
    "suggestions:12",
    "ceiling:12",
  ],
  wide: [
    "head:12",
    "hero:8 work:4",
    "stats:12",
    "assets:8 div:4",
    "limits:4 freedom:4 evolution:4",
    "suggestions:12",
    "ceiling:12",
  ],
};
