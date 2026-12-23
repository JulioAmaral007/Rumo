import type { MonthKey } from "@/types/month";

const MONTH_KEY_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

export const MONTH_NAMES = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
] as const;

export function isMonthKey(value: string): boolean {
  return MONTH_KEY_PATTERN.test(value);
}

export function makeMonthKey(year: number, monthIndex: number): MonthKey {
  return `${year}-${String(monthIndex + 1).padStart(2, "0")}`;
}

/** As contas de um mês são pagas no dia 10 do mês seguinte (vencimento do cartão). */
const BILL_DUE_DAY = 10;

/** "YYYY-MM-DD" em que vencem as contas do mês. */
export function getDueDate(month: MonthKey): string {
  return dateInMonth(shiftMonth(month, 1), BILL_DUE_DAY);
}

/** O "mês atual" do app: o mês do calendário em que `today` cai. */
export function currentMonthKey(today: string): MonthKey {
  return today.slice(0, 7);
}

export function parseMonthKey(key: MonthKey): { year: number; monthIndex: number } {
  const [year, month] = key.split("-").map(Number);
  return { year, monthIndex: month - 1 };
}

export function shiftMonth(key: MonthKey, delta: number): MonthKey {
  const { year, monthIndex } = parseMonthKey(key);
  const total = year * 12 + monthIndex + delta;
  return makeMonthKey(Math.floor(total / 12), ((total % 12) + 12) % 12);
}

/** Quantos meses vão de `from` até `to` (negativo se `to` for anterior). */
export function monthsBetween(from: MonthKey, to: MonthKey): number {
  const start = parseMonthKey(from);
  const end = parseMonthKey(to);
  return (end.year - start.year) * 12 + (end.monthIndex - start.monthIndex);
}

/** Nome do mês em minúsculas, para o meio de frases (ex.: "novembro"). */
export function monthName(key: MonthKey): string {
  return MONTH_NAMES[parseMonthKey(key).monthIndex].toLowerCase();
}

/** Para o meio de frases, ex.: "novembro de 2026"; no começo, use `capitalize`. */
export function monthLabel(key: MonthKey): string {
  return `${monthName(key)} de ${parseMonthKey(key).year}`;
}

/** Ex.: "nov/26". */
export function monthShortLabel(key: MonthKey): string {
  return `${monthName(key).slice(0, 3)}/${key.slice(2, 4)}`;
}

/** Data local no formato "YYYY-MM-DD" (nome do arquivo de backup). */
export function toDateInputValue(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

/** Data de hoje ("YYYY-MM-DD") no fuso local. */
export function todayDateValue(): string {
  return toDateInputValue(new Date());
}

export function daysInMonth(key: MonthKey): number {
  const { year, monthIndex } = parseMonthKey(key);
  return new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
}

/** "YYYY-MM-DD" de um dia do mês. */
export function dateInMonth(key: MonthKey, day: number): string {
  return `${key}-${String(day).padStart(2, "0")}`;
}

/** `true` só para datas que existem (31/11 não vale). */
export function isDateValue(value: string): boolean {
  const month = value.slice(0, 7);
  const day = Number(value.slice(8));
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && isMonthKey(month) && day >= 1 && day <= daysInMonth(month);
}

/** Soma dias a uma data "YYYY-MM-DD" (aritmética em UTC, imune a fuso e horário de verão). */
export function addDaysToDate(date: string, delta: number): string {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + delta)).toISOString().slice(0, 10);
}

/** Quantos dias há de `from` até `to` (negativo se `to` é antes). Em UTC, como `addDaysToDate`. */
export function daysBetweenDates(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
}

/** Dia da semana (0 = domingo) de uma data "YYYY-MM-DD", sem passar por fuso. */
export function weekdayOfDate(date: string): number {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

export const WEEKDAY_NAMES = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"] as const;

/** Ex.: "28/11". */
export function dayMonthLabel(date: string): string {
  return `${date.slice(8, 10)}/${date.slice(5, 7)}`;
}

/** Ex.: "Sábado, 28/11". */
export function dayLabel(date: string): string {
  return `${WEEKDAY_NAMES[weekdayOfDate(date)]}, ${dayMonthLabel(date)}`;
}
