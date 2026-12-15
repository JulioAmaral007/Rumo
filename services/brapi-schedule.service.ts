/**
 * Quando os proventos podem ser buscados na brapi. A conta está no teste do plano Pro (100 requisições que não
 * renovam), e cada resposta de proventos gasta uma. Por isso eles só saem em dois dias do mês, 5 e 26, no horário
 * de Brasília; nos outros dias vale a última resposta guardada. As cotações (plano gratuito) não passam por aqui.
 */
import { shiftMonth } from "@/lib/month";

/** Os dias do mês em que uma busca de proventos pode sair. Em ordem crescente. */
export const DIVIDEND_FETCH_DAYS = [5, 26] as const;

const BRASILIA_OFFSET_MS = -3 * 60 * 60 * 1000;

/** "YYYY-MM-DD" de Brasília (UTC−3, sem horário de verão). */
export function brasiliaDate(now: number): string {
  return new Date(now + BRASILIA_OFFSET_MS).toISOString().slice(0, 10);
}

function dateOf(month: string, day: number): string {
  return `${month}-${String(day).padStart(2, "0")}`;
}

/** Meia-noite de Brasília do dia "YYYY-MM-DD", em milissegundos. */
function startOfBrasiliaDay(date: string): number {
  return Date.parse(`${date}T00:00:00-03:00`);
}

/** Hoje é um dia em que a busca pode sair? */
export function isDividendFetchDay(now: number): boolean {
  const day = Number(brasiliaDate(now).slice(8, 10));
  return (DIVIDEND_FETCH_DAYS as readonly number[]).includes(day);
}

/** O dia de busca mais recente, hoje inclusive: o começo da "janela" a que uma resposta guardada pertence. */
export function getLatestFetchDate(now: number): string {
  const today = brasiliaDate(now);
  const month = today.slice(0, 7);
  const day = Number(today.slice(8, 10));
  const past = [...DIVIDEND_FETCH_DAYS].reverse().find((fetchDay) => fetchDay <= day);
  if (past !== undefined) return dateOf(month, past);
  return dateOf(shiftMonth(month, -1), DIVIDEND_FETCH_DAYS[DIVIDEND_FETCH_DAYS.length - 1]);
}

/** O próximo dia de busca, depois de hoje. */
export function getNextFetchDate(now: number): string {
  const today = brasiliaDate(now);
  const month = today.slice(0, 7);
  const day = Number(today.slice(8, 10));
  const next = DIVIDEND_FETCH_DAYS.find((fetchDay) => fetchDay > day);
  if (next !== undefined) return dateOf(month, next);
  return dateOf(shiftMonth(month, 1), DIVIDEND_FETCH_DAYS[0]);
}

/** Uma resposta guardada em `fetchedAt` ainda é a da janela atual (ninguém precisa buscar de novo)? */
export function isFromCurrentWindow(fetchedAt: number, now: number): boolean {
  return fetchedAt >= startOfBrasiliaDay(getLatestFetchDate(now));
}

/** Segundos até o próximo dia de busca. */
export function secondsUntilNextFetch(now: number): number {
  return Math.max(0, Math.ceil((startOfBrasiliaDay(getNextFetchDate(now)) - now) / 1000));
}

/**
 * De onde os proventos começam. Fica igual durante toda a janela, para a URL (e o cache) não mudar na virada do mês
 * e deixar a tela sem proventos até o próximo dia de busca. Doze meses com o do dia de busca: o suficiente para o
 * mês atual e os 11 antes dele.
 */
export function getDividendStartDate(now: number): string {
  return `${shiftMonth(getLatestFetchDate(now).slice(0, 7), -11)}-01`;
}

/** Os endpoints de proventos são os que gastam o teste do Pro. */
export function isDividendPath(pathname: string): boolean {
  return pathname.endsWith("/dividends");
}
