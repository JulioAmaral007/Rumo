import type { BoardLayouts } from "@/lib/board";

const LARGE_ROWS = ["map:12", "sheet:8 week:4", "chart:8 muscles:4", "measures:12", "plans:12", "history:12", "posture:6 guide:6"];

/**
 * A disposição em cada tamanho de tela (ver `lib/board.ts` e o `BOARD` do painel), pelo design "Treino" de 31/12/2026:
 * o mapa com o bloco de anotar no topo, os exercícios ao lado da semana, a evolução da carga ao lado dos músculos, as
 * medidas, as fichas e os últimos treinos na largura toda e, no fim, lordose e sistema (fechados).
 */
export const WORKOUT_BOARD: BoardLayouts = {
  phone: ["map", "sheet", "week", "chart", "muscles", "measures", "plans", "history", "posture", "guide"],
  tablet: [
    "map:2",
    "sheet:2",
    "week:2",
    "chart:2",
    "muscles:2",
    "measures:2",
    "plans:2",
    "history:2",
    "posture guide",
  ],
  laptop: LARGE_ROWS,
  wide: LARGE_ROWS,
};
