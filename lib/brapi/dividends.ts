/**
 * Proventos anunciados, um endpoint por classe: ações (plano Startup), FIIs e ETFs (plano Pro).
 * https://brapi.dev/docs/acoes/dividendos · /docs/fiis/dividendos · /docs/fundos/dividendos
 */
import "server-only";

import { fundDividendsResponseSchema, stockDividendsResponseSchema, type RawDividend } from "@/schemas/brapi.schema";
import type { DividendClass, DividendEvent, DividendProblem } from "@/types/market";

import type { BrapiStore } from "./budget";
import { brapiGet, brapiUrl, fetchBySymbols, type BatchResult } from "./client";

/** Proventos mudam pouco, e cada busca conta na cota do mês. */
const CACHE_SECONDS = 24 * 60 * 60;
const MAX_FUND_PAGES = 5;

/** As datas chegam como "2026-12-07T03:00:00.000Z" ou "2025-12-01 00:00:00+00". */
function toDate(value: string | null | undefined): string | null {
  return value && /^\d{4}-\d{2}-\d{2}/.test(value) ? value.slice(0, 10) : null;
}

function toEvents(symbol: string, dividends: RawDividend[]): DividendEvent[] {
  return dividends.flatMap(({ label, rate, rawRate, lastDatePrior, paymentDate }) => {
    const value = rawRate ?? rate;
    const name = label?.trim().toUpperCase() || "PROVENTO";
    // Amortização devolve capital: não é renda.
    if (!value || value <= 0 || name.startsWith("AMORTIZ")) return [];
    return [{ symbol, label: name, rate: value, recordDate: toDate(lastDatePrior), paymentDate: toDate(paymentDate) }];
  });
}

function readStocks(body: unknown): DividendEvent[] {
  return stockDividendsResponseSchema
    .parse(body)
    .results.flatMap(({ requestedSymbol, symbol, data }) =>
      toEvents(requestedSymbol ?? symbol, data?.cashDividends ?? [])
    );
}

function readFunds(body: unknown): DividendEvent[] {
  return fundDividendsResponseSchema.parse(body).dividends.flatMap((dividend) => toEvents(dividend.symbol, [dividend]));
}

/** O endpoint de fundos é paginado; vai um ticker por chamada, que todo plano com acesso aceita. */
async function fetchFunds(
  symbols: string[],
  startDate: string,
  store: BrapiStore
): Promise<BatchResult<DividendEvent>> {
  const result: BatchResult<DividendEvent> = { items: [], rejected: [], problem: null };
  const sorted = [...symbols].sort();
  const fundParams = (symbol: string, page: number) => ({ symbols: symbol, startDate, limit: "100", page: String(page) });
  // A primeira página de cada fundo numa consulta só ao cache (quase nenhum passa de uma página).
  await store.prefetch(sorted.map((symbol) => brapiUrl("/funds/dividends", fundParams(symbol, 1))));

  for (const symbol of sorted) {
    for (let page = 1; page <= MAX_FUND_PAGES; page++) {
      const response = await brapiGet("/funds/dividends", fundParams(symbol, page), CACHE_SECONDS, store);
      if (!response.ok) {
        const { problem } = response;
        if (!problem) result.rejected.push(symbol);
        else {
          result.problem ??= problem;
          // Sem acesso ou com a brapi fora do ar, os próximos só gastariam requisições.
          const keepsGoing = ["daily_limit", "rate_limited", "scheduled"].includes(problem.reason);
          if (!keepsGoing) return result;
        }
        break;
      }
      result.problem ??= response.warning;
      const parsed = fundDividendsResponseSchema.safeParse(response.body);
      if (!parsed.success) return { ...result, problem: { reason: "unavailable", retryAfter: null } };
      result.items.push(...readFunds(response.body));
      if (!parsed.data.pagination?.hasNextPage) break;
    }
  }

  return result;
}

type Fetcher = (symbols: string[], startDate: string, store: BrapiStore) => Promise<BatchResult<DividendEvent>>;

const FETCHERS: Record<DividendClass, Fetcher> = {
  stock: (symbols, startDate, store) =>
    fetchBySymbols("/stocks/dividends", symbols, { startDate }, CACHE_SECONDS, store, readStocks),
  fii: (symbols, startDate, store) =>
    fetchBySymbols("/fii/dividends", symbols, { startDate }, CACHE_SECONDS, store, readFunds),
  etf: fetchFunds,
};

/** Proventos com pagamento de `startDate` em diante, inclusive os já anunciados para o futuro. */
export async function getDividends(
  symbolsByClass: Record<DividendClass, string[]>,
  startDate: string,
  store: BrapiStore
): Promise<{ events: DividendEvent[]; problems: DividendProblem[] }> {
  const events: DividendEvent[] = [];
  const problems: DividendProblem[] = [];

  for (const assetClass of ["stock", "fii", "etf"] as const) {
    const symbols = [...new Set(symbolsByClass[assetClass])];
    // Sem `symbols`, o endpoint de fundos devolveria todos eles.
    if (symbols.length === 0) continue;

    const result = await FETCHERS[assetClass](symbols, startDate, store);
    events.push(...result.items);
    if (result.problem) problems.push({ assetClass, ...result.problem });
  }

  return { events, problems };
}
