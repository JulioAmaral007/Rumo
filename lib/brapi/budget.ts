/**
 * A cota do mês dividida por dia. O plano da conta tem 1.000 requisições mensais: divididas por 30, são 33 por
 * dia, sem acumular o que sobra. O contador e as respostas guardadas ficam no Supabase
 * (`supabase/add-brapi-budget.sql`), porque a memória do servidor zera a cada instância nova.
 */
import "server-only";

import type { createClient } from "@/lib/supabase/server";
import type { BrapiUsage } from "@/types/market";

const DAYS_PER_MONTH = 30;
/** Na dúvida, a cota pequena: com o padrão alto, o mês acabaria em poucos dias. */
const DEFAULT_MONTHLY_REQUESTS = 1_000;

/** `BRAPI_MONTHLY_REQUESTS` é a cota do plano contratado. */
export function getDailyLimit(): number {
  const monthly = Number(process.env.BRAPI_MONTHLY_REQUESTS) || DEFAULT_MONTHLY_REQUESTS;
  return Math.floor(monthly / DAYS_PER_MONTH);
}

/** O dia vira à meia-noite de Brasília (UTC−3, sem horário de verão). */
const BRASILIA_OFFSET_MS = -3 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

function brasiliaDay(now = Date.now()): string {
  return new Date(now + BRASILIA_OFFSET_MS).toISOString().slice(0, 10);
}

export function secondsUntilTomorrow(now = Date.now()): number {
  return Math.ceil((DAY_MS - ((now + BRASILIA_OFFSET_MS) % DAY_MS)) / 1000);
}

/** Uma resposta da brapi guardada: as boas e também as recusas, para não pagar por elas de novo. */
export interface CachedAnswer {
  status: number;
  code: string | null;
  body: unknown;
  fetchedAt: number;
}

export interface BrapiStore {
  /**
   * Lê de uma vez o que há guardado para estas URLs: uma ida ao banco em vez de uma por ticker. Depois, `read` responde
   * por elas sem consultar de novo. Se a leitura falhar, `read` consulta uma a uma, como antes.
   */
  prefetch: (urls: string[]) => Promise<void>;
  /** `null` se não há nada guardado (ou se não deu para ler). */
  read: (url: string) => Promise<CachedAnswer | null>;
  write: (url: string, answer: Omit<CachedAnswer, "fetchedAt">) => Promise<void>;
  /** Reserva uma requisição do dia. `false` quando as de hoje acabaram; lança erro se não der para contar. */
  consume: () => Promise<boolean>;
  /**
   * Quantas saíram hoje. Depois de um `consume`, é o número que ele devolveu (sem consultar); antes, uma consulta só,
   * reaproveitada: chamar no começo da rota adianta a leitura, em paralelo com o resto.
   */
  usage: () => Promise<BrapiUsage | null>;
}

/** Quantas URLs vão num `in (...)`: cada uma tem dezenas de caracteres, e o endereço da consulta tem limite. */
const PREFETCH_CHUNK = 40;

interface CacheRow {
  url: string;
  status: number;
  code: string | null;
  body: unknown;
  fetched_at: string;
}

function toAnswer(row: Omit<CacheRow, "url">): CachedAnswer {
  return { status: row.status, code: row.code, body: row.body, fetchedAt: Date.parse(row.fetched_at) };
}

type ServerClient = Awaited<ReturnType<typeof createClient>>;

/** Um por requisição da rota: o que ele lembra (cache lido, uso do dia) vale só durante ela. */
export function createBrapiStore(supabase: ServerClient): BrapiStore {
  /** O que já se sabe do cache nesta requisição; `null` = não há nada guardado para a URL. */
  const known = new Map<string, CachedAnswer | null>();
  /** O que o último `consume` devolveu: é o uso do dia mais novo que há. */
  let consumed: number | null = null;
  let storedUsage: Promise<number | null> | null = null;

  async function readUsage(): Promise<number | null> {
    const { data, error } = await supabase
      .from("brapi_usage")
      .select("requests")
      .eq("day", brasiliaDay())
      .maybeSingle();
    return error ? null : (data?.requests ?? 0);
  }

  return {
    async prefetch(urls) {
      const missing = [...new Set(urls)].filter((url) => !known.has(url));
      for (let start = 0; start < missing.length; start += PREFETCH_CHUNK) {
        const chunk = missing.slice(start, start + PREFETCH_CHUNK);
        const { data, error } = await supabase
          .from("brapi_cache")
          .select("url, status, code, body, fetched_at")
          .in("url", chunk);
        if (error) {
          console.error("brapi: cache não lido", error);
          return;
        }
        for (const url of chunk) known.set(url, null);
        for (const row of data as CacheRow[]) known.set(row.url, toAnswer(row));
      }
    },

    async read(url) {
      const remembered = known.get(url);
      if (remembered !== undefined) return remembered;
      const { data, error } = await supabase
        .from("brapi_cache")
        .select("status, code, body, fetched_at")
        .eq("url", url)
        .maybeSingle();
      if (error) console.error("brapi: cache não lido", error);
      if (!data) return null;
      return toAnswer(data);
    },

    async write(url, { status, code, body }) {
      const fetchedAt = new Date();
      known.set(url, { status, code, body, fetchedAt: fetchedAt.getTime() });
      const { error } = await supabase
        .from("brapi_cache")
        .upsert({ url, status, code, body, fetched_at: fetchedAt.toISOString() }, { onConflict: "user_id,url" });
      // A resposta já está em mãos: sem o cache, ela só custará outra requisição depois.
      if (error) console.error("brapi: cache não gravado", error);
    },

    async consume() {
      // Soma e confere o teto numa operação só: duas rotas ao mesmo tempo não passam dele.
      const limit = getDailyLimit();
      const { data, error } = await supabase.rpc("consume_brapi_request", { daily_limit: limit });
      if (error) throw error;
      // Nulo: as de hoje acabaram, e o uso está no teto.
      consumed = typeof data === "number" ? data : limit;
      return data !== null;
    },

    async usage() {
      storedUsage ??= readUsage();
      const stored = await storedUsage;
      const used = consumed ?? stored;
      return used === null ? null : { used, limit: getDailyLimit() };
    },
  };
}
