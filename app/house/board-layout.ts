import type { BoardLayouts } from "@/lib/board";

/**
 * A disposição dos cards da casa em cada tamanho de tela (`lib/board.ts`), abaixo do topo com o mapa (`HouseMap`). Cada
 * aba mostra só os seus: "Este mês" (cats a history) e "Notas fiscais" (offers a compare); a prancha se refaz sem os
 * outros. No celular, a ordem é a de uso: as metas, as compras e, por fim, as contas e as caixinhas.
 */
export const HOUSE_BOARD: BoardLayouts = {
  phone: ["cats", "week", "buys", "bills", "boxes", "history", "offers", "bought", "notes", "types", "prices", "compare"],
  tablet: ["cats:2", "week:2", "buys:2", "bills:2", "boxes:2", "history:2", "offers:2", "bought:2", "notes:2", "types:2", "prices:2", "compare:2"],
  laptop: ["cats:6 buys:6", "week:6 buys:6", "bills:6 boxes:6", "history:12", "offers:12", "bought:6 notes:6", "types:6 prices:6", "compare:12"],
  wide: ["cats:6 buys:6", "week:6 buys:6", "bills:6 boxes:6", "history:12", "offers:12", "bought:6 notes:6", "types:6 prices:6", "compare:12"],
};
