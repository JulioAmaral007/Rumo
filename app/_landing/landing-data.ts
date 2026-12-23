import type { MonthKey } from "@/types/month";

/**
 * Os números inventados da landing page, os do design do dono. Nunca vêm de conta nenhuma: a página é pública e não lê
 * dado. O mês de exemplo é fixo (dezembro de 2026), para o calendário e as frases baterem sempre.
 */
export const EXAMPLE_MONTH: MonthKey = "2026-12";
export const EXAMPLE = { hourlyRate: 30, hoursPerDay: 8, bills: 3180 } as const;
export const EXAMPLE_DAILY = EXAMPLE.hourlyRate * EXAMPLE.hoursPerDay;
/** Dias já lançados no exemplo de "Um lançamento por dia". */
export const EXAMPLE_LOGGED_DAYS = 11;

/** O mesmo valor por hora em meses diferentes. */
export const COMPARED_MONTHS: MonthKey[] = ["2026-11", "2026-12", "2027-01", "2027-02", "2027-03"];

export const PROJECTED_MONTHS: MonthKey[] = [
  "2026-12",
  "2027-01",
  "2027-02",
  "2027-03",
  "2027-04",
  "2027-05",
  "2027-06",
  "2027-07",
  "2027-08",
  "2027-09",
  "2027-10",
  "2027-11",
];

export const EXAMPLE_PURCHASES = [
  { name: "notebook", amount: 300, months: 8 },
  { name: "curso", amount: 260, months: 4 },
] as const;
export const EXAMPLE_FIXED = 2470;
export const EXAMPLE_ONE_OFF = 150;

export const EXAMPLE_BILLS = [
  { name: "Casa, minha parte", value: 1800, isPaid: false },
  { name: "Transporte", value: 300, isPaid: false },
  { name: "Notebook, 5 de 12", value: 300, isPaid: false },
  { name: "Curso, 3 de 6", value: 260, isPaid: false },
  { name: "Saúde", value: 220, isPaid: false },
  { name: "Dentista", value: 150, isPaid: false },
  { name: "MEI", value: 90, isPaid: true },
  { name: "Celular", value: 60, isPaid: true },
] as const;
