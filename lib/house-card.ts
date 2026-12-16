/**
 * De qual dos dois cartões foi a compra (0 ou 1, a posição da pessoa). Não há coluna para isso: a marca vai no começo da
 * descrição ("[1] geladeira"), que já é guardada e já entra no backup.
 */
export type CardHolder = 0 | 1;

const CARD_PREFIX = /^\[([01])\]\s*/;

/** O que sobra para a descrição, dentro dos 60 caracteres guardados. */
export const MAX_NOTE_TEXT = 56;

export function splitCardNote(note: string): { card: CardHolder | null; text: string } {
  const match = CARD_PREFIX.exec(note);
  if (!match) return { card: null, text: note };
  return { card: match[1] === "1" ? 1 : 0, text: note.slice(match[0].length) };
}

export function joinCardNote(card: CardHolder | null, text: string): string {
  return card === null ? text.trim() : `[${card}] ${text.trim()}`.trim();
}
