/** O que as duas rotas da brapi têm em comum. */
import "server-only";

import { createClient } from "@/lib/supabase/server";

import { createBrapiStore, type BrapiStore } from "./budget";

/** Ações, FIIs e ETFs da B3: quatro letras ou números e um ou dois dígitos (PETR4, MXRF11, B5P211). */
const TICKER = /^[A-Z0-9]{4}\d{1,2}$/;
const MAX_TICKERS = 100;

/**
 * Confere a sessão na própria rota (sem isso, qualquer um gastaria a cota da chave) e devolve o contador e o cache
 * da conta. `null` sem sessão.
 */
export async function openBrapiStore(): Promise<BrapiStore | null> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return data?.claims ? createBrapiStore(supabase) : null;
}

/** "PETR4,VALE3" → lista; `null` se algum não for um ticker ou forem demais. */
export function parseTickers(param: string | null): string[] | null {
  const symbols = (param ?? "").split(",").filter(Boolean);
  const unique = [...new Set(symbols.map((symbol) => symbol.trim().toUpperCase()))];
  return unique.length <= MAX_TICKERS && unique.every((symbol) => TICKER.test(symbol)) ? unique : null;
}
