import { getHolidayName } from "@/lib/holidays";
import { dateInMonth, daysInMonth, weekdayOfDate } from "@/lib/month";
import { round2 } from "@/lib/utils";
import type { MonthKey } from "@/types/month";

/**
 * As contas de exemplo da landing page, para quem ainda não tem conta. Aqui o mês é o do calendário, com os feriados
 * do app; o ciclo de pagamento de verdade é o de `getCycleEarnings`.
 */

/** Segundas a sextas do mês, na ordem, com o nome do feriado quando for um. */
function getWeekdays(month: MonthKey): { date: string; holiday: string | null }[] {
  return Array.from({ length: daysInMonth(month) }, (_, index) => dateInMonth(month, index + 1))
    .filter((date) => weekdayOfDate(date) >= 1 && weekdayOfDate(date) <= 5)
    .map((date) => ({ date, holiday: getHolidayName(date) }));
}

export function getWorkDates(month: MonthKey): string[] {
  return getWeekdays(month)
    .filter((day) => day.holiday === null)
    .map((day) => day.date);
}

export interface SimulatorInput {
  month: MonthKey;
  hourlyRate: number;
  hoursPerDay: number;
  monthlyBills: number;
}

/** "split" é o dia que termina de pagar as contas e ainda deixa dinheiro. */
export type SimulatorDayStatus = "bills" | "split" | "yours" | "holiday";

export interface SimulatorDay {
  date: string;
  status: SimulatorDayStatus;
  holiday: string | null;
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
  /** De segunda a sexta. */
  days: SimulatorDay[];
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
  const isExact = Math.abs(daysToCover * daily - bills) < 0.01;

  let worked = 0;
  const days = getWeekdays(month).map(({ date, holiday }): SimulatorDay => {
    if (holiday !== null) return { date, holiday, status: "holiday" };
    worked += 1;
    let status: SimulatorDayStatus = "bills";
    if (isCovered && worked > daysToCover) status = "yours";
    else if (isCovered && worked === daysToCover && !isExact) status = "split";
    return { date, holiday, status };
  });

  return {
    workDays: workDates.length,
    daily,
    income,
    surplus,
    coverDate: isCovered ? (workDates[Math.max(0, daysToCover - 1)] ?? null) : null,
    daysLeft: isCovered ? workDates.length - daysToCover : 0,
    missingHours: surplus < 0 && rate > 0 ? Math.ceil(-surplus / rate) : 0,
    days,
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
