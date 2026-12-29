import type { BoardLayouts } from "@/lib/board";

/**
 * A disposição em cada tamanho de tela (`lib/board.ts`). Cada card diz só o nome da sua área; o que não existe (sem
 * gastos) some e a grade se refaz. A ordem do celular é a de uso: o salário com a faixa de dias, o lançamento do dia,
 * as contas e depois o futuro.
 * - do notebook para cima (o desenho de 2026-12): o salário ao lado do lançamento; as contas na largura toda; os
 *   próximos meses ao lado da reserva e do atalho do treino; o ano fecha a página.
 */
const WIDE_ROWS = ["hero:8 today:4", "bills:12", "forecast:8 reserve:4", "forecast:8 training:4", "year:12"];

export const DASHBOARD_BOARD: BoardLayouts = {
  phone: ["hero", "today", "bills", "forecast", "reserve", "training", "year"],
  tablet: ["hero:2", "today:2", "bills:2", "forecast:2", "reserve:1 training:1", "year:2"],
  laptop: WIDE_ROWS,
  wide: WIDE_ROWS,
};
