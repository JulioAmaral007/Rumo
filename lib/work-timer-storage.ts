import { workTimerSchema, type WorkTimerState } from "@/schemas/work-timer.schema";
import { createTimer } from "@/services/work-timer.service";

/**
 * O cronômetro do dia fica no localStorage deste navegador (não entra no backup nem no banco): é estado de tela, e
 * sem isso recarregar a página no meio do expediente perderia as horas contadas.
 */
const TIMER_STORAGE_KEY = "rumo:work-timer";
const TIMER_EVENT = "rumo:work-timer-changed";

/** Sem storage (aba privada, bloqueio) o cronômetro vale só até recarregar. */
let memoryValue: string | null = null;
let storageBroken = false;

export function readRawTimer(): string | null {
  if (storageBroken) return memoryValue;
  try {
    return window.localStorage.getItem(TIMER_STORAGE_KEY);
  } catch {
    return memoryValue;
  }
}

/** Um valor de outro dia, ilegível ou inválido vira um cronômetro zerado: nunca trava a tela. */
export function parseTimer(raw: string | null, today: string): WorkTimerState {
  if (raw === null) return createTimer(today);
  try {
    const parsed = workTimerSchema.safeParse(JSON.parse(raw));
    if (parsed.success && parsed.data.date === today) return parsed.data;
  } catch {
    // JSON quebrado: cai no zerado.
  }
  return createTimer(today);
}

export function writeTimer(timer: WorkTimerState): void {
  const raw = JSON.stringify(timer);
  memoryValue = raw;
  try {
    window.localStorage.setItem(TIMER_STORAGE_KEY, raw);
  } catch {
    storageBroken = true;
  }
  window.dispatchEvent(new Event(TIMER_EVENT));
}

export function subscribeTimer(callback: () => void): () => void {
  // Mexido em outra aba: esta acompanha.
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === TIMER_STORAGE_KEY) callback();
  };
  window.addEventListener(TIMER_EVENT, callback);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(TIMER_EVENT, callback);
    window.removeEventListener("storage", onStorage);
  };
}
