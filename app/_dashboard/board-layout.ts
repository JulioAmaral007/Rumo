import type { BoardLayouts } from "@/lib/board";

/**
 * A disposição em cada tamanho de tela (`lib/board.ts`). Cada card diz só o nome da sua área; o que não existe (mês
 * aberto, sem gastos) some e a grade se refaz. A ordem do celular é a de uso: o resumo, o lançamento do dia e o
 * calendário onde se escolhe o dia, o salário e depois os gastos e o futuro.
 * - notebook (o desenho do redesenho): resumo ao lado de "Lançar hoje"; o salário do ciclo na largura toda; calendário
 *   ao lado das contas; três cards de leitura; os próximos meses ao lado do treino.
 * - tela larga: três cards por linha.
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
    "installments",
    "reserve",
    "training",
  ],
  tablet: [
    "hero:2",
    "today:1 calendar:1",
    "close:2",
    "salary:2",
    "expenses:1 weight:1",
    "expenses:1 installments:1",
    "reserve:1 training:1",
    "forecast:2",
  ],
  laptop: [
    "hero:8 today:4",
    "close:12",
    "salary:12",
    "calendar:6 expenses:6",
    "weight:4 installments:4 reserve:4",
    "forecast:8 training:4",
  ],
  wide: [
    "hero:8 today:4",
    "close:12",
    "salary:12",
    "calendar:4 expenses:4 weight:4",
    "installments:4 reserve:4 training:4",
    "forecast:12",
  ],
};
