/** Os proventos recebidos em cada ano, para ver se a renda está crescendo. Calculado, nunca guardado. */
import { parseMonthKey } from "@/lib/month";
import { round2 } from "@/lib/utils";
import type { DividendPayment } from "@/types/asset";
import type { DividendYear } from "@/types/portfolio-analysis";

/** Mais anos que isto deixam o card alto demais: ficam os últimos. */
const MAX_YEARS = 8;

/** Do primeiro ano com provento até o de hoje, sem pular os que não tiveram nenhum. O anunciado e ainda não pago fica fora. */
export function getDividendYears(payments: DividendPayment[], today: string): DividendYear[] {
  const byYear = new Map<number, number>();
  for (const { month, amount, upcoming } of payments) {
    if (upcoming || month === null) continue;
    const { year } = parseMonthKey(month);
    byYear.set(year, (byYear.get(year) ?? 0) + amount);
  }
  if (byYear.size === 0) return [];

  const current = Number(today.slice(0, 4));
  const first = Math.max(Math.min(...byYear.keys()), current - MAX_YEARS + 1);
  return Array.from({ length: Math.max(0, current - first + 1) }, (_, index) => ({
    year: first + index,
    amount: round2(byYear.get(first + index) ?? 0),
  }));
}
