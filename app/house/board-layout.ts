import type { BoardLayouts } from "@/lib/board";

/** A disposição da casa em cada tamanho de tela (`lib/board.ts`). No celular, a ordem é a de uso: quanto cada um paga, lançar compra, a semana. */
export const HOUSE_BOARD: BoardLayouts = {
  phone: ["head", "split", "buys", "week", "card", "bills", "boxes", "history", "cost", "changes", "pace", "cats"],
  tablet: ["head:2", "split:2", "boxes:1 week:1", "card:2", "bills:1 buys:1", "history:2", "cost:2", "changes:2", "pace:2", "cats:2"],
  laptop: ["head:12", "split:8 boxes:4", "card:7 week:5", "bills:5 buys:7", "history:12", "cost:7 changes:5", "pace:7 cats:5"],
  wide: ["head:12", "split:8 boxes:4", "card:7 week:5", "bills:5 buys:7", "history:12", "cost:7 changes:5", "pace:7 cats:5"],
};
