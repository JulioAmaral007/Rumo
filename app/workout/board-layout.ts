import type { BoardLayouts } from "@/lib/board";

/**
 * A disposição em cada tamanho de tela (ver `lib/board.ts` e o `BOARD` do painel), com a mesma estrutura das outras
 * páginas: o título, o resumo ao lado do card escuro da semana, os quatro números, os exercícios na largura toda,
 * séries por músculo ao lado dos recordes, cargas ao lado das medidas e, no fim, lordose e sistema (fechados).
 * - celular: uma coluna, na ordem de uso (o dia, o resumo e já os exercícios). Tablet: duas colunas.
 */
// "Treino e trabalho" (`training`, vindo do painel em 2026-12-20) fica depois de cargas e medidas, na largura toda.
export const WORKOUT_BOARD: BoardLayouts = {
  phone: [
    "head",
    "week",
    "hero",
    "session",
    "stats",
    "volume",
    "records",
    "loads",
    "measures",
    "training",
    "posture",
    "guide",
  ],
  tablet: [
    "head:2",
    "hero:2",
    "week:2",
    "stats:2",
    "session:2",
    "volume records",
    "loads measures",
    "training:2",
    "posture guide",
  ],
  laptop: [
    "head:12",
    "hero:8 week:4",
    "stats:12",
    "session:12",
    "volume:6 records:6",
    "loads:6 measures:6",
    "training:12",
    "posture:6 guide:6",
  ],
  wide: [
    "head:12",
    "hero:8 week:4",
    "stats:12",
    "session:12",
    "volume:6 records:6",
    "loads:6 measures:6",
    "training:12",
    "posture:6 guide:6",
  ],
};
