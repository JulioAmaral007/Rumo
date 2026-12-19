import { round2 } from "@/lib/utils";

/**
 * O simulador da landing page: uma conta de exemplo, para quem ainda não tem conta. Não usa calendário (o app usa o
 * ciclo real, `getCycleEarnings`); aqui o mês tem a média de semanas do ano.
 */
export const WEEKS_PER_MONTH = 52 / 12;

export interface SimulatorInput {
  hourlyRate: number;
  hoursPerDay: number;
  daysPerWeek: number;
  monthlyBills: number;
}

export interface SimulatorResult {
  workDays: number;
  daily: number;
  income: number;
  /** Salário menos as contas; negativo quando falta. */
  surplus: number;
  /** O dia trabalhado (1, 2, ...) em que o acumulado chega às contas; 0 sem contas; `null` se não chega no mês. */
  coverDay: number | null;
  /** O que sobra em 12 meses iguais a este; 0 quando falta. */
  yearly: number;
  /** Quanto entrou depois de cada dia trabalhado. */
  cumulative: number[];
}

export function simulateMonth({ hourlyRate, hoursPerDay, daysPerWeek, monthlyBills }: SimulatorInput): SimulatorResult {
  const workDays = Math.round(Math.max(0, daysPerWeek) * WEEKS_PER_MONTH);
  const daily = round2(Math.max(0, hourlyRate) * Math.max(0, hoursPerDay));
  const income = round2(daily * workDays);
  const bills = Math.max(0, monthlyBills);
  const surplus = round2(income - bills);
  const cumulative = Array.from({ length: workDays }, (_, index) => round2(daily * (index + 1)));

  let coverDay: number | null = null;
  if (bills === 0) coverDay = 0;
  else {
    const reached = cumulative.findIndex((earned) => earned >= bills);
    coverDay = reached === -1 ? null : reached + 1;
  }

  return { workDays, daily, income, surplus, coverDay, yearly: surplus > 0 ? round2(surplus * 12) : 0, cumulative };
}
