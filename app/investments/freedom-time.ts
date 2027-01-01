/** Os prazos e os títulos do "Viver de renda". */
import { monthName, shiftMonth } from "@/lib/month";
import { MAX_YEARS_TO_GOAL, type FreedomStep, type TimeToGoal } from "@/services/financial-freedom.service";
import type { MonthKey } from "@/types/month";

import { formatWholeReais, spellCount } from "./asset-format";

/** Até quantos meses à frente vale dizer o mês da chegada em vez do prazo. */
const NEAR_MONTHS = 24;

/** "1 mês", "8 meses", "1 ano", "15 anos". */
export function formatDuration(months: number): string {
  if (months < 12) return `${months} ${months === 1 ? "mês" : "meses"}`;
  const years = Math.round(months / 12);
  return `${years} ${years === 1 ? "ano" : "anos"}`;
}

export function formatTime(time: TimeToGoal): string {
  switch (time.kind) {
    case "reached":
      return "já paga";
    case "no-input":
      return "sem aportes";
    case "too-long":
      return `mais de ${MAX_YEARS_TO_GOAL} anos`;
    case "months":
      return formatDuration(time.months);
  }
}

/** "dez/2027". */
function formatArrival(month: MonthKey, months: number): string {
  const arrival = shiftMonth(month, months);
  return `${monthName(arrival).slice(0, 3)}/${arrival.slice(0, 4)}`;
}

/** O prazo em destaque e, embaixo, a outra forma de dizê-lo: perto, o mês da chegada vem primeiro. */
export function describeArrival(time: TimeToGoal, month: MonthKey): { main: string; detail: string | null } {
  if (time.kind !== "months") return { main: formatTime(time), detail: null };
  const arrival = formatArrival(month, time.months);
  const duration = formatDuration(time.months);
  return time.months < NEAR_MONTHS ? { main: arrival, detail: `em ${duration}` } : { main: duration, detail: arrival };
}

/** O título do card: em quanto tempo a renda chega à meta (ou paga todas as contas, quando elas passam dela). */
export function describeGoal(steps: readonly FreedomStep[]): string {
  const last = steps.at(-1);
  if (!last) return "Viver de renda";
  const goal = last.isGoal ? `${formatWholeReais(last.monthly)} por mês` : null;
  if (last.time.kind === "reached") return goal ? `A renda já chega a ${goal}` : "A renda já paga todas as contas";
  if (last.time.kind === "no-input") return "Viver de renda começa no primeiro aporte";
  return `${goal ?? "Viver de renda"} em ${formatTime(last.time)}`;
}

/** Quantas contas vêm antes, para a última não esconder o caminho: "Seis das 8 contas em 15 anos." */
export function describeProgress(steps: readonly FreedomStep[]): string {
  const bills = steps.filter((step) => !step.isGoal);
  // Sem o degrau da meta, a última conta é o próprio fim, que o título já diz.
  const before = bills.length === steps.length ? bills.slice(0, -1) : bills;
  const timed = before.filter((step) => step.time.kind === "months" || step.time.kind === "reached");
  const last = timed.at(-1);
  if (!last || bills.length < 2) return "";
  const count = spellCount(timed.length, true);
  const total = spellCount(bills.length, true);
  const when = last.time.kind === "months" ? `em ${formatDuration(last.time.months)}` : timed.length === 1 ? "já está paga" : "já estão pagas";
  const sentence = `${count} das ${total} contas ${when}.`;
  return sentence.charAt(0).toUpperCase() + sentence.slice(1);
}
