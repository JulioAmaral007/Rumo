import type { BoardLayouts } from "@/lib/board";

/**
 * A disposição em cada tamanho de tela (`lib/board.ts`). Cada card diz só o nome da sua área; o que não existe (mês
 * aberto, sem gastos) some e a grade se refaz. A ordem do celular é a de uso: o resumo, o lançamento do dia e o
 * calendário onde se escolhe o dia, o salário e depois os gastos e o futuro.
 * - notebook (o desenho do redesenho): resumo ao lado de "Lançar hoje"; o salário do ciclo na largura toda; calendário
 *   ao lado das contas; quatro cards de leitura, dois a dois; os próximos meses ao lado do que fazer com a sobra.
 * - tela larga: três cards por linha, e a mesma última linha do notebook.
 */
export const DASHBOARD_BOARD: BoardLayouts = {
  phone: [
    "hero",
    "close",
    "today",
    "calendar",
    "salary",
    "expenses",
    "weight",
    "forecast",
    "surplus",
    "installments",
    "reserve",
  ],
  // "Treino e trabalho" foi para a página de treino (pedido do dono, 2026-12-20).
  tablet: [
    "hero:2",
    "today:1 calendar:1",
    "close:2",
    "salary:2",
    "expenses:1 weight:1",
    "expenses:1 installments:1",
    "expenses:1 reserve:1",
    "forecast:2",
    "surplus:2",
  ],
  laptop: [
    "hero:8 today:4",
    "close:12",
    "salary:8 calendar:4",
    "expenses:4 weight:4 installments:4",
    "expenses:4 forecast:8",
    "reserve:4 surplus:8",
  ],
  wide: [
    "hero:8 today:4",
    "close:12",
    "salary:8 calendar:4",
    "expenses:4 weight:4 installments:4",
    "expenses:4 forecast:8",
    "reserve:4 surplus:8",
  ],
};
