/**
 * Proventos direto do site da B3 (https://sistemaswebb3-listados.b3.com.br), sem chave e sem cota. O endpoint não é
 * documentado e pode mudar sem aviso: por isso a última resposta de cada ticker fica guardada, e quem chama ainda tem
 * a brapi para o ticker que nunca veio.
 *
 * O guardado usa a tabela de cache da brapi (`brapi_cache`), com a chave `b3:TICKER`. Além de cache, é o histórico: a B3
 * só lista os pagamentos do ano corrente (`mergeDividends`).
 */
import "server-only";

import type { BrapiStore } from "@/lib/brapi/budget";
import { withRetry } from "@/lib/retry";
import { companyResponseSchema, fundResponseSchema, storedDividendsSchema, type RawCashDividend } from "@/schemas/b3.schema";
import { brasiliaDate } from "@/services/brapi-schedule.service";
import { mergeDividends, toDividendEvents } from "@/services/exchange-dividends.service";
import type { DividendClass, DividendEvent, DividendProblem } from "@/types/market";

const BASE_URL = "https://sistemaswebb3-listados.b3.com.br";
/** Quando responde, é em menos de 1 s. */
const TIMEOUT_MS = 4_000;
const MAX_ATTEMPTS = 2;
/** Um provento é anunciado dias antes da data-com: duas buscas por dia bastam. */
const CACHE_MS = 12 * 60 * 60 * 1000;
const HEADERS = { "User-Agent": "investment-tracker/1.0" };

const CLASSES = ["stock", "fii", "etf"] as const satisfies DividendClass[];

/** O pedido vai no próprio endereço, em base64. */
async function fetchB3(path: string, params: Record<string, string | number>): Promise<unknown> {
  const encoded = encodeURIComponent(Buffer.from(JSON.stringify(params)).toString("base64"));
  const response = await fetch(`${BASE_URL}/${path}/${encoded}`, {
    headers: HEADERS,
    cache: "no-store",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`B3: HTTP ${response.status}`);
  const body: unknown = await response.json();
  // Conforme o pedido, o JSON vem direto ou dentro de um texto.
  return typeof body === "string" ? JSON.parse(body) : body;
}

/** As quatro primeiras letras do ticker são a empresa ou o fundo; a resposta traz todos os papéis dele. */
async function fetchCashDividends(symbol: string, assetClass: DividendClass): Promise<RawCashDividend[]> {
  const issuer = symbol.slice(0, 4);
  if (assetClass === "stock") {
    const params = { issuingCompany: issuer, language: "pt-br" };
    const body = await fetchB3("listedCompaniesProxy/CompanyCall/GetListedSupplementCompany", params);
    return companyResponseSchema.parse(body).flatMap((company) => company.cashDividends);
  }
  // `cnpj` e `typeFund` são exigidos, mas não mudam a resposta: vale para FII, FIAGRO, FI-Infra e ETF.
  const params = { cnpj: "0", identifierFund: issuer, typeFund: 7 };
  return fundResponseSchema.parse(await fetchB3("fundsProxy/fundsCall/GetListedSupplementFunds", params)).cashDividends;
}

interface SymbolResult {
  events: DividendEvent[];
  status: "ok" | "outdated" | "unanswered";
}

/** `isDown`: a B3 já falhou nesta visita; vale só o guardado. */
async function getSymbolDividends(
  symbol: string,
  assetClass: DividendClass,
  store: BrapiStore,
  isDown: boolean
): Promise<SymbolResult> {
  const key = `b3:${symbol}`;
  const cached = await store.read(key);
  const stored = storedDividendsSchema.safeParse(cached?.body);
  if (cached && stored.success && Date.now() - cached.fetchedAt < CACHE_MS) return { events: stored.data, status: "ok" };

  const fallback: SymbolResult = stored.success
    ? { events: stored.data, status: "outdated" }
    : { events: [], status: "unanswered" };
  if (isDown) return fallback;

  try {
    const fresh = toDividendEvents(symbol, assetClass, await withRetry(() => fetchCashDividends(symbol, assetClass), MAX_ATTEMPTS));
    const events = mergeDividends(fresh, stored.data ?? [], brasiliaDate(Date.now()));
    await store.write(key, { status: 200, code: null, body: events });
    return { events, status: "ok" };
  } catch (error) {
    console.error(`[dividends:b3] ${symbol}`, error);
    return fallback;
  }
}

export interface ExchangeDividends {
  events: DividendEvent[];
  problems: DividendProblem[];
  /** Os tickers sem resposta nem nada guardado: quem chama pode tentar outra fonte. */
  unanswered: Record<DividendClass, string[]>;
}

export async function getExchangeDividends(
  symbolsByClass: Record<DividendClass, string[]>,
  store: BrapiStore
): Promise<ExchangeDividends> {
  const requests = CLASSES.flatMap((assetClass) => symbolsByClass[assetClass].map((symbol) => ({ assetClass, symbol })));
  await store.prefetch(requests.map(({ symbol }) => `b3:${symbol}`));

  const events: DividendEvent[] = [];
  const failedClasses = new Set<DividendClass>();
  const unanswered: ExchangeDividends["unanswered"] = { stock: [], fii: [], etf: [] };
  let isDown = false;
  // Um por vez: cada resposta leva uns 0,1 s, e pedidos em rajada fazem o site parar de responder por alguns segundos.
  // Quando ele para, não adianta esperar ticker por ticker: os que faltarem são buscados na próxima visita.
  for (const { symbol, assetClass } of requests) {
    const result = await getSymbolDividends(symbol, assetClass, store, isDown);
    events.push(...result.events);
    if (result.status === "ok") continue;
    isDown = true;
    failedClasses.add(assetClass);
    if (result.status === "unanswered") unanswered[assetClass].push(symbol);
  }

  const problems = [...failedClasses].map(
    (assetClass): DividendProblem => ({ assetClass, reason: "exchange_unavailable", retryAfter: null })
  );
  return { events, problems, unanswered };
}
