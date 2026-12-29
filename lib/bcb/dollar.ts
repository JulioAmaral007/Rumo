/** O dólar oficial (PTAX, venda) de um dia. */
import "server-only";

import { addDaysToDate } from "@/lib/month";
import { seriesSchema } from "@/schemas/bcb.schema";
import type { DollarRate } from "@/types/economy";

import { fetchBcb, seriesUrl } from "./client";

const DOLLAR_SERIES = 1;
/** Sem cotação no fim de semana e nos feriados: vale a do último dia útil, que cabe nesta folga. */
const LOOKBACK_DAYS = 10;
/** A cotação de hoje sai no começo da tarde. */
const CACHE_SECONDS = 60 * 60;

export async function getDollarRate(date: string): Promise<DollarRate | null> {
  const url = seriesUrl(DOLLAR_SERIES, addDaysToDate(date, -LOOKBACK_DAYS), date);
  const latest = seriesSchema.parse(await fetchBcb(url, CACHE_SECONDS)).at(-1);
  return latest ? { rate: latest.value, date: latest.date } : null;
}
