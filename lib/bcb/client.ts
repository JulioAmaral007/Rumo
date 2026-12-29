/**
 * As APIs públicas do Banco Central (https://dadosabertos.bcb.gov.br): séries (SGS) e expectativas (Focus). Sem chave
 * e sem cota: o cache é o do Next, só para não pedir o mesmo a cada visita.
 */
import "server-only";

import { createClient } from "@/lib/supabase/server";

const SERIES_URL = "https://api.bcb.gov.br/dados/serie/bcdata.sgs";
const TIMEOUT_MS = 8_000;

/** O dado é público, mas as rotas não: sem sessão, qualquer um usaria o servidor para consultar o Banco Central. */
export async function hasSession(): Promise<boolean> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return Boolean(data?.claims);
}

async function request(url: string, init: RequestInit): Promise<unknown> {
  const response = await fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok) throw new Error(`Banco Central: HTTP ${response.status}`);
  return response.json();
}

/**
 * Quem chama confere o corpo com zod. De vez em quando o Banco Central responde 304 ou vazio a um pedido bom, e o
 * seguinte funciona: vale uma segunda tentativa, fora do cache para não repetir uma resposta vazia guardada.
 */
export async function fetchBcb(url: string, cacheSeconds: number): Promise<unknown> {
  try {
    return await request(url, { next: { revalidate: cacheSeconds } });
  } catch {
    return request(url, { cache: "no-store" });
  }
}

const toBcbDate = (date: string) => date.split("-").reverse().join("/");

/** O endereço de uma série entre duas datas "YYYY-MM-DD"; sem `to`, até o último valor publicado. */
export function seriesUrl(series: number, from: string, to?: string): string {
  const params = new URLSearchParams({ formato: "json", dataInicial: toBcbDate(from) });
  if (to) params.set("dataFinal", toBcbDate(to));
  return `${SERIES_URL}.${series}/dados?${params}`;
}
