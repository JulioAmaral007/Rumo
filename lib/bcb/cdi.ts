/** O CDI de cada dia útil. */
import "server-only";

import { addDaysToDate } from "@/lib/month";
import { cdiSeriesSchema } from "@/schemas/bcb.schema";
import type { CdiDay } from "@/types/cdi";

import { fetchBcb, seriesUrl } from "./client";

const CDI_SERIES = 12;
/** Sai um valor por dia útil, à noite: algumas vezes por dia bastam. */
const CACHE_SECONDS = 6 * 60 * 60;
/** O Banco Central recusa mais de 10 anos de uma série diária por consulta. */
const MAX_YEARS = 10;

/** De 1º de janeiro do ano pedido (ou de 10 anos atrás, o que vier depois) até o último dia publicado. */
export async function getCdiHistory(fromYear: number, today: string): Promise<CdiDay[]> {
  const requested = `${fromYear}-01-01`;
  const oldest = addDaysToDate(`${Number(today.slice(0, 4)) - MAX_YEARS}${today.slice(4)}`, 1);
  const from = requested > oldest ? requested : oldest;
  return cdiSeriesSchema.parse(await fetchBcb(seriesUrl(CDI_SERIES, from), CACHE_SECONDS));
}
