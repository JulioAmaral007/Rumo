import "server-only";

import { quoteResponseSchema } from "@/schemas/brapi.schema";
import type { Quote, QuotesResult } from "@/types/market";

import type { BrapiStore } from "./budget";
import { fetchBySymbols } from "./client";

/** No plano gratuito a brapi atualiza os preços a cada 30 minutos: buscar antes disso gasta à toa. */
const CACHE_SECONDS = 30 * 60;

function readQuotes(body: unknown): Quote[] {
  return quoteResponseSchema.parse(body).results.map(({ requestedSymbol, symbol, data }) => ({
    symbol: requestedSymbol ?? symbol,
    name: data?.longName || data?.shortName || null,
    // Preço zero ou ausente não é um preço.
    price: data?.regularMarketPrice || null,
    changePercent: data?.regularMarketChangePercent ?? null,
    time: data?.regularMarketTime || null,
  }));
}

/** Cotações de ações, FIIs e ETFs por `GET /api/v2/stocks/quote`. */
export async function getStockQuotes(symbols: string[], store: BrapiStore): Promise<QuotesResult> {
  const unique = [...new Set(symbols)];
  const { items, rejected, problem } = await fetchBySymbols(
    "/stocks/quote",
    unique,
    {},
    CACHE_SECONDS,
    store,
    readQuotes
  );

  // Num lote, os tickers que não existem ficam fora de `results`; sem nenhum, a resposta é 404.
  const found = new Set(items.map((quote) => quote.symbol));
  const missing = problem ? rejected : unique.filter((symbol) => !found.has(symbol));

  return { quotes: items, missing, problem };
}
