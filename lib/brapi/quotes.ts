import "server-only";

import { quoteResponseSchema } from "@/schemas/brapi.schema";
import type { Quote, QuotesResult } from "@/types/market";

import { getDailyLimit, type BrapiStore } from "./budget";
import { fetchBySymbols } from "./client";

/** A brapi atualiza os preços a cada 30 minutos no máximo: buscar antes disso gasta à toa. */
const MIN_CACHE_SECONDS = 30 * 60;
const DAY_SECONDS = 24 * 60 * 60;
/** Parte da cota do dia que fica para os proventos e para as recusas guardadas. */
const RESERVED_REQUESTS = 3;

/**
 * Por quanto tempo uma cotação vale. Cada ticker é uma requisição, e a cota do dia é pequena: o tempo cresce com a
 * carteira, para a cota durar o dia todo em vez de acabar nas primeiras aberturas do app.
 */
function quoteCacheSeconds(tickers: number, dailyLimit = getDailyLimit()): number {
  const spendable = Math.max(1, dailyLimit - RESERVED_REQUESTS);
  return Math.min(DAY_SECONDS, Math.max(MIN_CACHE_SECONDS, Math.ceil((DAY_SECONDS * tickers) / spendable)));
}

function readQuotes(body: unknown): Quote[] {
  return quoteResponseSchema.parse(body).results.map(({ requestedSymbol, symbol, data }) => ({
    symbol: requestedSymbol ?? symbol,
    name: data?.longName || data?.shortName || null,
    // Preço zero ou ausente não é um preço.
    price: data?.regularMarketPrice || null,
    changePercent: data?.regularMarketChangePercent ?? null,
    time: data?.regularMarketTime || null,
    source: "brapi",
  }));
}

/** Cotações de ações, FIIs e ETFs por `GET /api/v2/stocks/quote`. */
export async function getStockQuotes(symbols: string[], store: BrapiStore): Promise<QuotesResult> {
  const unique = [...new Set(symbols)];
  const { items, rejected, problem } = await fetchBySymbols(
    "/stocks/quote",
    unique,
    {},
    quoteCacheSeconds(unique.length),
    store,
    readQuotes
  );

  // Num lote, os tickers que não existem ficam fora de `results`; sem nenhum, a resposta é 404.
  const found = new Set(items.map((quote) => quote.symbol));
  const missing = problem ? rejected : unique.filter((symbol) => !found.has(symbol));

  return { quotes: items, missing, problem };
}
