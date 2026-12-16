import { useSyncExternalStore } from "react";

import type { WorkedHours } from "@/types/income";

/** Horas digitadas (ou vindas do cronômetro) em "Lançar hoje" e ainda não salvas. */
export interface DraftHours {
  date: string;
  hours: WorkedHours;
}

let draft: DraftHours | null = null;
const listeners = new Set<() => void>();

/** O formulário do dia publica o que está nos campos; a casa de hoje no calendário já mostra isso. Não grava nada. */
export function setDraftHours(next: DraftHours | null): void {
  if (
    next === draft ||
    (next && draft && next.date === draft.date && next.hours.morning === draft.hours.morning && next.hours.afternoon === draft.hours.afternoon)
  )
    return;
  draft = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useDraftHours(): DraftHours | null {
  return useSyncExternalStore(subscribe, () => draft, () => null);
}
