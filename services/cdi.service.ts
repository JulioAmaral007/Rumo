/** O CDI publicado pelo Banco Central: a taxa ao ano de hoje e quanto ele rendeu entre duas datas. */
import { getHolidayName } from "@/lib/holidays";
import { addDaysToDate, daysBetweenDates, weekdayOfDate } from "@/lib/month";
import { round2 } from "@/lib/utils";
import type { CdiDay, OfficialCdi } from "@/types/cdi";

const BUSINESS_DAYS_PER_YEAR = 252;
const DAYS_PER_YEAR = 365;

/** 0,050788% ao dia → 13,65% ao ano, com as duas casas em que a taxa é anunciada. */
export function toAnnualRate(dailyRate: number): number {
  return round2(((1 + dailyRate / 100) ** BUSINESS_DAYS_PER_YEAR - 1) * 100);
}

/** `days` vem do mais antigo para o mais novo. `null` sem resposta do Banco Central. */
export function getOfficialCdi(days: CdiDay[]): OfficialCdi | null {
  const latest = days.at(-1);
  return latest ? { annualRate: toAnnualRate(latest.rate), date: latest.date } : null;
}

/**
 * A taxa que deve substituir a salva, ou `null` para deixá-la como está. Uma taxa salva que o Banco Central já publicou
 * só ficou velha; uma que ele nunca publicou no período foi digitada pela pessoa, e vale a dela.
 */
export function getRateUpdate(savedRate: number, days: CdiDay[]): number | null {
  const official = getOfficialCdi(days);
  if (!official || official.annualRate === savedRate) return null;
  return days.some((day) => toAnnualRate(day.rate) === savedRate) ? official.annualRate : null;
}

function isBusinessDay(date: string): boolean {
  const weekday = weekdayOfDate(date);
  return weekday !== 0 && weekday !== 6 && getHolidayName(date) === null;
}

/**
 * Por quanto R$ 1 aplicado em `from` a 100% do CDI se multiplicou até `today`, bruto. O dinheiro rende o CDI do dia em
 * que entra, e o de hoje ainda não rendeu. O que o Banco Central não cobre segue `annualRate` (a taxa salva): os anos
 * antes do histórico em dias corridos. Os últimos dias úteis, ainda não publicados, repetem a última taxa.
 */
export function getCdiFactor(days: CdiDay[], annualRate: number, from: string, today: string): number {
  const estimate = (start: string, end: string) =>
    (1 + annualRate / 100) ** (Math.max(0, daysBetweenDates(start, end)) / DAYS_PER_YEAR);
  if (from >= today) return 1;

  const first = days.at(0);
  const latest = days.at(-1);
  if (!first || !latest) return estimate(from, today);

  let factor = from < first.date ? estimate(from, first.date) : 1;
  for (const day of days) {
    if (day.date >= from && day.date < today) factor *= 1 + day.rate / 100;
  }
  const nextDay = addDaysToDate(latest.date, 1);
  for (let date = from > nextDay ? from : nextDay; date < today; date = addDaysToDate(date, 1)) {
    if (isBusinessDay(date)) factor *= 1 + latest.rate / 100;
  }
  return factor;
}
