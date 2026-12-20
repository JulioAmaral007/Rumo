import type { BoardLayouts } from "@/lib/board";

/**
 * A disposição da casa em cada tamanho de tela (`lib/board.ts`). Cada aba mostra só o topo e os seus cards: "Este mês"
 * (split a boxes), "Mês a mês" (cost a cats) e "Notas fiscais" (notes a compare); a prancha se refaz sem os outros.
 * No celular, a ordem é a de uso: quanto cada um paga, lançar compra, o cartão e a semana.
 */
export const HOUSE_BOARD: BoardLayouts = {
  phone: ["head", "split", "entry", "card", "week", "buys", "bills", "boxes", "cost", "changes", "pace", "cats", "notes", "types", "prices", "compare"],
  tablet: ["head:2", "split:2", "entry:2", "card:1 week:1", "buys:2", "bills:1 boxes:1", "cost:2", "changes:2", "pace:2", "cats:2", "notes:2", "types:2", "prices:2", "compare:2"],
  laptop: ["head:12", "split:8 entry:4", "card:5 buys:7", "week:5 buys:7", "bills:6 boxes:6", "cost:7 changes:5", "pace:5 cats:7", "notes:7 types:5", "prices:5 compare:7"],
  wide: ["head:12", "split:8 entry:4", "card:5 buys:7", "week:5 buys:7", "bills:6 boxes:6", "cost:7 changes:5", "pace:5 cats:7", "notes:7 types:5", "prices:5 compare:7"],
};
