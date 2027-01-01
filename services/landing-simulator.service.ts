import { getHolidayName } from "@/lib/holidays";
import { dateInMonth, daysInMonth, weekdayOfDate } from "@/lib/month";
import { round2 } from "@/lib/utils";
import type { MonthKey } from "@/types/month";

/**
 * As contas de exemplo da landing page, para quem ainda não tem conta. Aqui o mês é o do calendário, com os feriados
 * do app; o ciclo de pagamento de verdade é o de `getCycleEarnings`.
 */

/** Os dias úteis do mês, na ordem: de segunda a sexta, sem os feriados nacionais. */
export function getWorkDates(month: MonthKey): string[] {
  return Array.from({ length: daysInMonth(month) }, (_, index) => dateInMonth(month, index + 1)).filter(
    (date) => weekdayOfDate(date) >= 1 && weekdayOfDate(date) <= 5 && getHolidayName(date) === null
  );
}

export interface SimulatorInput {
  month: MonthKey;
  hourlyRate: number;
  hoursPerDay: number;
  monthlyBills: number;
}

export interface SimulatorResult {
  workDays: number;
  daily: number;
  income: number;
  /** Salário menos as contas; negativo quando falta. */
  surplus: number;
  /** A data em que as contas ficam pagas; `null` se o mês não paga. */
  coverDate: string | null;
  /** Dias de trabalho depois das contas pagas. */
  daysLeft: number;
  /** Horas a mais para fechar o mês quando falta. */
  missingHours: number;
  /** Quanto do salário vai para as contas, de 0 a 1. */
  billsShare: number;
}

export function simulateMonth({ month, hourlyRate, hoursPerDay, monthlyBills }: SimulatorInput): SimulatorResult {
  const workDates = getWorkDates(month);
  const rate = Math.max(0, hourlyRate);
  const daily = round2(rate * Math.max(0, hoursPerDay));
  const income = round2(daily * workDates.length);
  const bills = Math.max(0, monthlyBills);
  const surplus = round2(income - bills);
  const daysToCover = daily > 0 ? Math.ceil(bills / daily - 1e-9) : Number.POSITIVE_INFINITY;
  const isCovered = daysToCover <= workDates.length;

  return {
    workDays: workDates.length,
    daily,
    income,
    surplus,
    coverDate: isCovered ? (workDates[Math.max(0, daysToCover - 1)] ?? null) : null,
    daysLeft: isCovered ? workDates.length - daysToCover : 0,
    missingHours: surplus < 0 && rate > 0 ? Math.ceil(-surplus / rate) : 0,
    billsShare: income > 0 ? Math.min(1, bills / income) : 1,
  };
}

export interface ExamplePurchase {
  name: string;
  amount: number;
  /** Quantas parcelas ainda faltam, contando a do primeiro mês. */
  months: number;
}

export interface ProjectionInput {
  months: MonthKey[];
  daily: number;
  fixed: number;
  purchases: readonly ExamplePurchase[];
  /** Gasto avulso, só no primeiro mês. */
  oneOff: number;
}

export interface ProjectedMonth {
  month: MonthKey;
  surplus: number;
  installments: number;
  /** A compra que paga a última parcela neste mês. */
  ending: string | null;
}

/** Os próximos meses do exemplo: cada parcela que acaba aumenta a sobra do mês seguinte. */
export function projectMonths({ months, daily, fixed, purchases, oneOff }: ProjectionInput): ProjectedMonth[] {
  return months.map((month, index) => {
    const active = purchases.filter((purchase) => index < purchase.months);
    const installments = round2(active.reduce((sum, purchase) => sum + purchase.amount, 0));
    const income = daily * getWorkDates(month).length;

    return {
      month,
      installments,
      surplus: round2(income - fixed - installments - (index === 0 ? oneOff : 0)),
      ending: active.find((purchase) => purchase.months === index + 1)?.name ?? null,
    };
  });
}

/** Quanto o mês com mais dias úteis paga a mais que o com menos, no mesmo ritmo. */
export function getMonthSpread(months: readonly MonthKey[], daily: number): number {
  const counts = months.map((month) => getWorkDates(month).length);
  return counts.length === 0 ? 0 : round2((Math.max(...counts) - Math.min(...counts)) * daily);
}
