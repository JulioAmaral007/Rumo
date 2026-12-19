/**
 * Chamadas à brapi (https://brapi.dev/docs), só no servidor: a chave (`BRAPI_API_KEY`) não pode chegar ao
 * navegador. Sem a chave, a brapi só responde pelos ativos de teste (PETR4, VALE3, MGLU3, ITUB4…).
 *
 * Cada requisição que sai é contada no limite do dia (`budget.ts`). O que foi buscado há pouco vem do cache, e
 * quando não dá para buscar de novo (limite, 429, falha) vale a última resposta, com um aviso.
 */
import "server-only";

import {
  isDividendFetchDay,
  isDividendPath,
  isFromCurrentWindow,
  secondsUntilNextFetch,
} from "@/services/brapi-schedule.service";
import type { MarketProblem } from "@/types/market";

import { secondsUntilTomorrow, type BrapiStore, type CachedAnswer } from "./budget";

const BASE_URL = "https://brapi.dev/api/v2";
const TIMEOUT_MS = 10_000;
/** Um 429 com espera curta é o limite de requisições simultâneas: vale esperar e tentar mais uma vez. */
const MAX_WAIT_SECONDS = 3;
/** Quando o 429 vem sem `Retry-After`. */
const DEFAULT_RETRY_SECONDS = 60;
/** Recusas (400, 403, 404) valem por um dia: depois de mudar de plano, a novidade aparece no dia seguinte. */
const REFUSAL_TTL_SECONDS = 24 * 60 * 60;

type BrapiResponse =
  /** `warning`: não deu para buscar de novo, e `body` é a última resposta guardada. */
  | { ok: true; body: unknown; warning: MarketProblem | null }
  /** `problem` é `null` nos erros do pedido em si (400, 404), que quem chama resolve. */
  | { ok: false; status: number; code: string | null; problem: MarketProblem | null };

/** O plano gratuito aceita uma requisição por vez: elas saem em fila. */
let queue: Promise<unknown> = Promise.resolve();
/** Até quando um `Retry-After` manda não chamar de novo. */
let blockedUntil = 0;

/** Os endpoints já avisados, para o aviso sair uma vez por endpoint e não a cada requisição. */
const warnedDeprecations = new Set<string>();

/**
 * A brapi avisa que um endpoint vai sair mandando `Deprecation` e `Sunset` (a data de remoção) em toda resposta
 * (https://brapi.dev/docs/versioning). Só registra: dá tempo de migrar antes de a tela quebrar.
 */
function noteDeprecation(url: string, response: Response): void {
  if (response.headers.get("deprecation") === null) return;
  const { pathname } = new URL(url);
  if (warnedDeprecations.has(pathname)) return;
  warnedDeprecations.add(pathname);
  const sunset = response.headers.get("sunset");
  const successor = response.headers.get("link");
  console.warn(
    `brapi: ${pathname} está descontinuado${sunset ? ` e sai em ${sunset}` : ""}${successor ? ` (${successor})` : ""}.`
  );
}

/** `Retry-After` vem em segundos ou como data. */
function parseRetryAfter(header: string | null, now = Date.now()): number | null {
  if (!header) return null;
  const seconds = Number(header);
  if (Number.isFinite(seconds)) return Math.max(0, Math.ceil(seconds));
  const date = Date.parse(header);
  return Number.isNaN(date) ? null : Math.max(0, Math.ceil((date - now) / 1000));
}

function problem(reason: MarketProblem["reason"], retryAfter: number | null = null): MarketProblem {
  return { reason, retryAfter };
}

async function readCode(response: Response): Promise<string | null> {
  try {
    const body: unknown = await response.json();
    return typeof body === "object" && body !== null && "code" in body && typeof body.code === "string"
      ? body.code
      : null;
  } catch {
    return null;
  }
}

function fromAnswer({ status, code, body }: Omit<CachedAnswer, "fetchedAt">): BrapiResponse {
  if (status === 200) return { ok: true, body, warning: null };
  return { ok: false, status, code, problem: status === 403 ? problem("forbidden") : null };
}

async function send(url: string, ttlSeconds: number, store: BrapiStore, mayRetry: boolean): Promise<BrapiResponse> {
  const cached = await store.read(url);
  // Proventos gastam o teste do plano Pro, que não renova: saem só nos dias 5 e 26, e fora deles vale o que está
  // guardado, por mais velho que seja. Quem está na janela atual (buscou no último dia de busca ou depois) não busca.
  if (isDividendPath(new URL(url).pathname)) {
    const now = Date.now();
    if (cached && isFromCurrentWindow(cached.fetchedAt, now)) return fromAnswer(cached);
    if (!isDividendFetchDay(now)) {
      if (cached) return fromAnswer(cached);
      return { ok: false, status: 0, code: null, problem: problem("scheduled", secondsUntilNextFetch(now)) };
    }
  } else if (cached) {
    const ttl = cached.status === 200 ? ttlSeconds : REFUSAL_TTL_SECONDS;
    if (Date.now() - cached.fetchedAt < ttl * 1000) return fromAnswer(cached);
  }

  /** Sem resposta nova, a antiga (se for boa) ainda serve. */
  const fail = (status: number, value: MarketProblem, code: string | null = null): BrapiResponse =>
    cached?.status === 200
      ? { ok: true, body: cached.body, warning: value }
      : { ok: false, status, code, problem: value };

  const waiting = Math.ceil((blockedUntil - Date.now()) / 1000);
  if (waiting > 0) return fail(429, problem("rate_limited", waiting));

  try {
    // Sem como contar, não se chama: o limite do dia não pode ser furado.
    if (!(await store.consume())) return fail(0, problem("daily_limit", secondsUntilTomorrow()));
  } catch (error) {
    console.error("brapi: não foi possível contar a requisição", error);
    return fail(0, problem("no_budget"));
  }

  const key = process.env.BRAPI_API_KEY?.trim();
  let response: Response;
  try {
    response = await fetch(url, {
      headers: key ? { Authorization: `Bearer ${key}` } : {},
      // O cache é o do `store`: assim toda chamada que sai daqui é uma requisição de verdade.
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    console.error("brapi: sem resposta", error);
    return fail(0, problem("unavailable"));
  }

  noteDeprecation(url, response);

  const { status } = response;
  if (response.ok) {
    let body: unknown;
    try {
      body = await response.json();
    } catch (error) {
      console.error("brapi: resposta que não é JSON", error);
      return fail(status, problem("unavailable"));
    }
    await store.write(url, { status: 200, code: null, body });
    return { ok: true, body, warning: null };
  }

  const code = await readCode(response);

  if (status === 429) {
    const retryAfter = parseRetryAfter(response.headers.get("retry-after"));
    if (mayRetry && retryAfter !== null && retryAfter <= MAX_WAIT_SECONDS) {
      await new Promise((resolve) => setTimeout(resolve, retryAfter * 1000));
      return send(url, ttlSeconds, store, false);
    }
    const seconds = retryAfter ?? DEFAULT_RETRY_SECONDS;
    blockedUntil = Date.now() + seconds * 1000;
    return fail(status, problem("rate_limited", seconds), code);
  }
  if (status === 400 || status === 403 || status === 404) {
    const answer = { status, code, body: null };
    await store.write(url, answer);
    return fromAnswer(answer);
  }
  if (status === 401) return fail(status, problem(key ? "unauthorized" : "missing_key"), code);

  console.error(`brapi: HTTP ${status} ${code ?? ""}`);
  return fail(status, problem("unavailable"), code);
}

/** A URL de uma chamada: é também a chave do cache (`brapi_cache.url`). */
export function brapiUrl(path: string, params: Record<string, string>): string {
  return `${BASE_URL}${path}?${new URLSearchParams(params)}`;
}

export function brapiGet(
  path: string,
  params: Record<string, string>,
  ttlSeconds: number,
  store: BrapiStore
): Promise<BrapiResponse> {
  const url = brapiUrl(path, params);
  const result = queue.then(() => send(url, ttlSeconds, store, true));
  queue = result.catch(() => undefined);
  return result;
}

export interface BatchResult<T> {
  items: T[];
  /** Tickers que a brapi não reconheceu neste endpoint. */
  rejected: string[];
  /** O primeiro problema que impediu alguma busca (os itens podem incluir respostas guardadas). */
  problem: MarketProblem | null;
}

/** Quantos tickers cabem por chamada no plano: 1 no gratuito, 10 no Startup, 20 no Pro. */
function getBatchSize(): number {
  return Math.max(1, Math.floor(Number(process.env.BRAPI_SYMBOLS_PER_REQUEST) || 1));
}

/** Com estes, pedir o próximo não gasta nada, e o que está guardado ainda aparece. */
const KEEPS_GOING = new Set<MarketProblem["reason"]>(["daily_limit", "no_budget", "rate_limited", "scheduled"]);

/**
 * Busca com `symbols`, em lotes do tamanho do plano. Um lote recusado vai um a um: o plano pode aceitar menos do
 * que o configurado, ou um único ticker no endpoint errado derrubar os outros.
 */
export async function fetchBySymbols<T>(
  path: string,
  symbols: string[],
  params: Record<string, string>,
  ttlSeconds: number,
  store: BrapiStore,
  read: (body: unknown) => T[]
): Promise<BatchResult<T>> {
  // Em ordem, a mesma carteira pede sempre as mesmas URLs, e o cache vale.
  const sorted = [...symbols].sort();
  const size = getBatchSize();
  const pending: string[][] = [];
  for (let start = 0; start < sorted.length; start += size) pending.push(sorted.slice(start, start + size));
  // O cache de todos os lotes numa consulta só; sem isso, cada ticker esperaria a sua ida ao banco, em fila.
  await store.prefetch(pending.map((batch) => brapiUrl(path, { ...params, symbols: batch.join(",") })));

  const result: BatchResult<T> = { items: [], rejected: [], problem: null };

  for (let batch = pending.shift(); batch; batch = pending.shift()) {
    const response = await brapiGet(path, { ...params, symbols: batch.join(",") }, ttlSeconds, store);

    if (response.ok) {
      result.problem ??= response.warning;
      try {
        result.items.push(...read(response.body));
      } catch (error) {
        console.error(`brapi: resposta inesperada de ${path}`, error);
        result.problem ??= problem("unavailable");
        break;
      }
      continue;
    }

    const { status } = response;
    if (batch.length > 1 && (status === 400 || status === 403)) {
      pending.unshift(...batch.map((symbol) => [symbol]));
      continue;
    }
    if (response.problem) {
      result.problem ??= response.problem;
      if (KEEPS_GOING.has(response.problem.reason)) continue;
      break;
    }
    result.rejected.push(...batch);
  }

  return result;
}
