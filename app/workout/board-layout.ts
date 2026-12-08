import type { BoardLayouts } from "@/lib/board";

/**
 * A disposição em cada tamanho de tela (ver `lib/board.ts` e o `BOARD` do painel), com a mesma estrutura das outras
 * páginas: o título, o resumo ao lado do card escuro da semana, os quatro números, os exercícios na largura toda,
 * cargas ao lado das medidas e, embaixo, registro, lordose e sistema.
 * - celular: uma coluna, na ordem de uso (o dia, o resumo e já os exercícios). Tablet: duas colunas.
 */
export const WORKOUT_BOARD: BoardLayouts = {
  phone: ["head", "week", "hero", "session", "stats", "loads", "measures", "history", "posture", "guide"],
  tablet: ["head:2", "hero:2", "week:2", "stats:2", "session:2", "loads measures", "history:2", "posture guide"],
  laptop: ["head:12", "hero:8 week:4", "stats:12", "session:12", "loads:6 measures:6", "history:4 posture:4 guide:4"],
  wide: ["head:12", "hero:8 week:4", "stats:12", "session:12", "loads:6 measures:6", "history:4 posture:4 guide:4"],
};
