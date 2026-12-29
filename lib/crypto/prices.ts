/**
 * O preço das criptos em reais, sem chave: o Mercado Bitcoin (https://api.mercadobitcoin.net/api/v4/docs) e, para a
 * moeda que ele não negocia ou quando ele não responde, a CoinGecko (https://docs.coingecko.com).
 */
import "server-only";

import { coinGeckoSchema, mercadoBitcoinSchema } from "@/schemas/prices.schema";
import type { Quote } from "@/types/market";

const TIMEOUT_MS = 8_000;
const CACHE_SECONDS = 10 * 60;
/** O Mercado Bitcoin recusa quem não diz o que é. */
const HEADERS = { "User-Agent": "investment-tracker/1.0", Accept: "application/json" };

async function fetchJson(url: string): Promise<unknown> {
  const response = await fetch(url, {
    headers: HEADERS,
    next: { revalidate: CACHE_SECONDS },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

const toTime = (seconds: number | null | undefined) => (seconds ? new Date(seconds * 1000).toISOString() : null);

async function fetchMercadoBitcoin(coins: string[]): Promise<Quote[]> {
  const pairs = coins.map((coin) => `${coin}-BRL`).join(",");
  const tickers = mercadoBitcoinSchema.parse(
    await fetchJson(`https://api.mercadobitcoin.net/api/v4/tickers?symbols=${pairs}`)
  );
  return tickers.flatMap(({ pair, last, open, date }): Quote[] =>
    last > 0
      ? [
          {
            symbol: pair.replace(/-BRL$/, ""),
            name: null,
            price: last,
            changePercent: open ? (last / open - 1) * 100 : null,
            time: toTime(date),
            source: "mercado-bitcoin",
          },
        ]
      : []
  );
}

/** Uma sigla repetida entre moedas vale pela de maior valor de mercado: é o padrão da CoinGecko. */
async function fetchCoinGecko(coins: string[]): Promise<Quote[]> {
  const params = new URLSearchParams({
    symbols: coins.join(",").toLowerCase(),
    vs_currencies: "brl",
    include_24hr_change: "true",
    include_last_updated_at: "true",
  });
  const prices = coinGeckoSchema.parse(await fetchJson(`https://api.coingecko.com/api/v3/simple/price?${params}`));
  return coins.flatMap((coin): Quote[] => {
    const found = prices[coin.toLowerCase()];
    if (!found?.brl) return [];
    return [
      {
        symbol: coin,
        name: null,
        price: found.brl,
        changePercent: found.brl_24h_change ?? null,
        time: toTime(found.last_updated_at),
        source: "coingecko",
      },
    ];
  });
}

/** `failed`: alguma moeda ficou sem preço porque uma das duas não respondeu, e não por não existir. */
export async function getCryptoQuotes(coins: string[]): Promise<{ quotes: Quote[]; failed: boolean }> {
  const quotes: Quote[] = [];
  let failed = false;
  for (const fetchQuotes of [fetchMercadoBitcoin, fetchCoinGecko]) {
    const found = new Set(quotes.map((quote) => quote.symbol));
    const pending = coins.filter((coin) => !found.has(coin));
    if (pending.length === 0) return { quotes, failed: false };
    try {
      quotes.push(...(await fetchQuotes(pending)));
    } catch (error) {
      console.error("[prices:crypto]", error);
      failed = true;
    }
  }
  return { quotes, failed: failed && quotes.length < coins.length };
}
