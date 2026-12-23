import type { BoardLayouts } from "@/lib/board";

/**
 * A disposição da casa em cada tamanho de tela (`lib/board.ts`). Cada aba mostra só o topo e os seus cards: "Este mês"
 * (split a history) e "Notas fiscais" (notes a compare); a prancha se refaz sem os outros. No celular, a ordem é a de
 * uso: quanto cada um paga, lançar compra, as metas, as compras e, por fim, as contas e as caixinhas.
 */
export const HOUSE_BOARD: BoardLayouts = {
  phone: ["head", "split", "entry", "cats", "week", "buys", "bills", "boxes", "history", "notes", "types", "prices", "compare"],
  tablet: ["head:2", "split:2", "entry:2", "cats:2", "week:2", "buys:2", "bills:2", "boxes:2", "history:2", "notes:2", "types:2", "prices:2", "compare:2"],
  laptop: ["head:12", "split:8 entry:4", "cats:6 buys:6", "week:6 buys:6", "bills:6 boxes:6", "history:12", "notes:7 types:5", "prices:5 compare:7"],
  wide: ["head:12", "split:8 entry:4", "cats:6 buys:6", "week:6 buys:6", "bills:6 boxes:6", "history:12", "notes:7 types:5", "prices:5 compare:7"],
};
