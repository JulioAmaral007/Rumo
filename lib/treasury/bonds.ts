/**
 * O preço de resgate dos títulos, sem chave. A lista do site do Tesouro Direto traz o preço do dia, mas não é
 * documentada; a reserva é o arquivo do Tesouro Transparente (https://www.tesourotransparente.gov.br/ckan/dataset/
 * taxas-dos-titulos-ofertados-pelo-tesouro-direto), dado aberto com um ou dois dias úteis de atraso.
 */
import "server-only";

import { unstable_cache } from "next/cache";

import { daysBetweenDates, todayDateValue } from "@/lib/month";
import { withRetry } from "@/lib/retry";
import { treasurySiteSchema } from "@/schemas/prices.schema";
import { findBond, parseLatestBonds, toBonds, type TreasuryBond } from "@/services/treasury.service";
import type { Quote } from "@/types/market";

const SITE_URL = "https://www.tesourodireto.com.br/o/rentabilidade/resgatar";
const FILE_URL =
  "https://www.tesourotransparente.gov.br/ckan/dataset/df56aa42-484a-4a59-8184-7676580c81e3/resource/796d2059-14e9-44e3-80c9-2d9e30b405c1/download/precotaxatesourodireto.csv";
const HEADERS = { "User-Agent": "investment-tracker/1.0" };
/** O arquivo tem 15 MB, do dia mais novo para o mais antigo. Um dia ocupa uns 4 KB: o começo basta. */
const HEAD_BYTES = 32 * 1024;
const SITE_TIMEOUT_MS = 5_000;
/** O servidor do arquivo é instável: responde em até 6 s ou deixa a conexão parada. */
const FILE_TIMEOUT_MS = 8_000;
const MAX_ATTEMPTS = 2;
/** O preço muda durante o dia. */
const CACHE_SECONDS = 60 * 60;
/** Mais velho que isto, a fonte parou ou mudou: um preço antigo não pode passar por atual. */
const MAX_AGE_DAYS = 15;

async function readSite(): Promise<TreasuryBond[]> {
  const response = await fetch(SITE_URL, {
    headers: HEADERS,
    cache: "no-store",
    signal: AbortSignal.timeout(SITE_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`Tesouro Direto: HTTP ${response.status}`);
  return toBonds(Object.values(treasurySiteSchema.parse(await response.json())).flat());
}

async function readFile(): Promise<TreasuryBond[]> {
  const response = await fetch(FILE_URL, {
    headers: HEADERS,
    cache: "no-store",
    signal: AbortSignal.timeout(FILE_TIMEOUT_MS),
  });
  if (!response.ok || !response.body) throw new Error(`Tesouro Transparente: HTTP ${response.status}`);
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let head = "";
  try {
    while (head.length < HEAD_BYTES) {
      const { done, value } = await reader.read();
      if (done) break;
      head += decoder.decode(value, { stream: true });
    }
  } finally {
    // Larga o resto dos 15 MB.
    await reader.cancel().catch(() => undefined);
  }
  return parseLatestBonds(head);
}

/** Lança se a fonte não responde ou só tem preço velho. */
async function readRecent(read: () => Promise<TreasuryBond[]>): Promise<TreasuryBond[]> {
  const today = todayDateValue();
  const bonds = (await withRetry(read, MAX_ATTEMPTS)).filter(({ date }) => daysBetweenDates(date, today) <= MAX_AGE_DAYS);
  if (bonds.length === 0) throw new Error("Tesouro: sem preço recente");
  return bonds;
}

/**
 * O cache é por fora do `fetch`: o dele guardaria o arquivo inteiro. Vencido, o último preço ainda é servido enquanto o
 * novo é buscado, então a espera só acontece na primeira vez.
 */
const cached = (key: string, read: () => Promise<TreasuryBond[]>) =>
  unstable_cache(() => readRecent(read), [key], { revalidate: CACHE_SECONDS });

const getSiteBonds = cached("treasury-site", readSite);
const getFileBonds = cached("treasury-file", readFile);

async function readOrNull(source: string, read: () => Promise<TreasuryBond[]>): Promise<TreasuryBond[] | null> {
  try {
    return await read();
  } catch (error) {
    console.error(`[prices:treasury] ${source} sem resposta`, error);
    return null;
  }
}

/**
 * O preço de cada nome da carteira; o que não foi achado fica de fora. O arquivo é consultado para o que a lista do site
 * não traz, e não só quando ela falha: em feriado ela pode vir só com o Tesouro Reserva. `failed` diz que uma fonte
 * necessária não respondeu, para a tela não culpar o nome.
 */
export async function getTreasuryQuotes(names: string[]): Promise<{ quotes: Quote[]; failed: boolean }> {
  const site = (await readOrNull("site", getSiteBonds)) ?? [];
  const needsFile = names.some((name) => !findBond(name, site));
  const file = needsFile ? await readOrNull("arquivo", getFileBonds) : [];

  const quotes = names.flatMap((name): Quote[] => {
    const bond = findBond(name, site) ?? findBond(name, file ?? []);
    if (!bond) return [];
    const maturity = bond.maturity.split("-").reverse().join("/");
    return [
      {
        symbol: name,
        name: `${bond.name}, vence em ${maturity}`,
        price: bond.price,
        changePercent: null,
        time: bond.date,
        source: "treasury",
      },
    ];
  });
  return { quotes, failed: file === null };
}
