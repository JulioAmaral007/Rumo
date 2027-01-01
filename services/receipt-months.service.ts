/** De quais meses (faturas) são as notas por trás de um número, e como dizer isso numa linha curta. */
import { monthName, monthsBetween } from "@/lib/month";
import type { MonthKey } from "@/types/month";

import { getInvoiceMonth } from "./house-summary.service";

/** A partir de quantos meses seguidos vale "out a dez" em vez de citar cada um. */
const MIN_RANGE = 3;
const ABBREVIATION_LENGTH = 3;

const list = new Intl.ListFormat("pt-BR");

/** As faturas em que as notas dessas datas caem, sem repetir, da mais antiga para a mais nova. */
export function getReceiptMonths(dates: string[]): MonthKey[] {
  return [...new Set(dates.map(getInvoiceMonth))].sort();
}

/** Ex.: "dez", "out e dez", "out a dez". Sem o ano: o período tem no máximo 12 meses, então o nome não se repete. */
export function formatReceiptMonths(months: MonthKey[]): string {
  const runs: MonthKey[][] = [];
  for (const month of months) {
    const run = runs.at(-1);
    const previous = run?.at(-1);
    if (run && previous && monthsBetween(previous, month) === 1) run.push(month);
    else runs.push([month]);
  }
  const names = runs.flatMap((run) => {
    const short = run.map((month) => monthName(month).slice(0, ABBREVIATION_LENGTH));
    return short.length >= MIN_RANGE ? [`${short[0]} a ${short.at(-1)}`] : short;
  });
  return list.format(names);
}
