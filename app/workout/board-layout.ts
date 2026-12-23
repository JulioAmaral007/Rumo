import type { BoardLayouts } from "@/lib/board";

/**
 * A disposição em cada tamanho de tela (ver `lib/board.ts` e o `BOARD` do painel), pelo design "Treino" de dezembro de
 * 2026: a ficha do dia ao lado do bloco de anotar série, a evolução da carga ao lado da semana, as medidas e as fichas
 * na largura toda, os músculos ao lado dos últimos treinos e, no fim, lordose e sistema (fechados).
 * - celular e tablet: anotar vem antes da ficha, que é o que se usa na academia.
 */
export const WORKOUT_BOARD: BoardLayouts = {
  phone: ["head", "now", "sheet", "chart", "week", "measures", "plans", "muscles", "history", "posture", "guide"],
  tablet: [
    "head:2",
    "now:2",
    "sheet:2",
    "chart:2",
    "week:2",
    "measures:2",
    "plans:2",
    "muscles history",
    "posture guide",
  ],
  laptop: [
    "head:12",
    "sheet:8 now:4",
    "chart:8 week:4",
    "measures:12",
    "plans:12",
    "muscles:6 history:6",
    "posture:6 guide:6",
  ],
  wide: [
    "head:12",
    "sheet:8 now:4",
    "chart:8 week:4",
    "measures:12",
    "plans:12",
    "muscles:6 history:6",
    "posture:6 guide:6",
  ],
};
