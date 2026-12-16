import { useSyncExternalStore } from "react";

import type { PriceCeilingAsset } from "@/services/price-ceiling.service";

/** Os números de uma sugestão levados para a calculadora de "Preço teto". Só vive na tela: nada é guardado. */
export interface CeilingPrefill {
  /** Muda a cada envio: a calculadora recomeça com os números novos, mesmo para o mesmo código. */
  nonce: number;
  ticker: string;
  asset: PriceCeilingAsset;
  price: number;
  dividends: number | null;
  eps: number | null;
  bvps: number | null;
  /** Os números de apoio da pesquisa (P/VP, ROE...), para o checklist mostrar ao lado do indicador. */
  facts: { label: string; value: string }[];
}

let current: CeilingPrefill | null = null;
let counter = 0;
const listeners = new Set<() => void>();

function emit(): void {
  listeners.forEach((listener) => listener());
}

/** "Abrir no Preço teto": leva os números da sugestão para a calculadora. */
export function sendToCeiling(prefill: Omit<CeilingPrefill, "nonce">): void {
  counter += 1;
  current = { ...prefill, nonce: counter };
  emit();
}

export function clearCeilingPrefill(): void {
  if (current === null) return;
  current = null;
  emit();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useCeilingPrefill(): CeilingPrefill | null {
  return useSyncExternalStore(subscribe, () => current, () => null);
}
