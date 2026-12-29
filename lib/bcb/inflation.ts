/** A inflação (IPCA): a de 12 meses, prevista pelo mercado ou já acontecida, e a de cada mês. */
import "server-only";

import { addDaysToDate } from "@/lib/month";
import { focusSchema, seriesSchema } from "@/schemas/bcb.schema";
import type { Inflation, InflationReport } from "@/types/economy";

import { fetchBcb, seriesUrl } from "./client";

const MONTHLY_SERIES = 433;
const PAST_YEAR_SERIES = 13522;
/** O IPCA sai uma vez por mês, com algumas semanas de atraso: em 120 dias há sempre algum. */
const PAST_YEAR_WINDOW_DAYS = 120;
const CACHE_SECONDS = 6 * 60 * 60;

/** A mediana mais nova do Boletim Focus (`baseCalculo` 0: as respostas dos últimos 30 dias). */
const FOCUS_URL =
  "https://olinda.bcb.gov.br/olinda/servico/Expectativas/versao/v1/odata/ExpectativasMercadoInflacao12Meses" +
  `?$top=1&$filter=${encodeURIComponent("Indicador eq 'IPCA' and Suavizada eq 'S' and baseCalculo eq 0")}` +
  `&$orderby=${encodeURIComponent("Data desc")}&$select=Data,Mediana&$format=json`;

async function getForecast(): Promise<Inflation | null> {
  const latest = focusSchema.parse(await fetchBcb(FOCUS_URL, CACHE_SECONDS)).value.at(0);
  return latest ? { annualRate: latest.Mediana, source: "forecast", date: latest.Data } : null;
}

async function getPastYear(today: string): Promise<Inflation | null> {
  const url = seriesUrl(PAST_YEAR_SERIES, addDaysToDate(today, -PAST_YEAR_WINDOW_DAYS));
  const latest = seriesSchema.parse(await fetchBcb(url, CACHE_SECONDS)).at(-1);
  return latest ? { annualRate: latest.value, source: "past", date: latest.date } : null;
}

async function getAnnual(today: string): Promise<Inflation | null> {
  try {
    const forecast = await getForecast();
    if (forecast) return forecast;
  } catch (error) {
    console.error("[bcb:focus]", error);
  }
  return getPastYear(today);
}

async function getMonths(fromYear: number): Promise<InflationReport["months"]> {
  const series = seriesSchema.parse(await fetchBcb(seriesUrl(MONTHLY_SERIES, `${fromYear}-01-01`), CACHE_SECONDS));
  return series.map(({ date, value }) => ({ month: date.slice(0, 7), rate: value }));
}

/** Uma parte que falha não derruba a outra: cada uma serve a um pedaço da página. */
export async function getInflationReport(fromYear: number, today: string): Promise<InflationReport> {
  const [annual, months] = await Promise.allSettled([getAnnual(today), getMonths(fromYear)]);
  for (const result of [annual, months]) {
    if (result.status === "rejected") console.error("[bcb:ipca]", result.reason);
  }
  return {
    annual: annual.status === "fulfilled" ? annual.value : null,
    months: months.status === "fulfilled" ? months.value : [],
  };
}
