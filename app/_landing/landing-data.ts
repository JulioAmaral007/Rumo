/**
 * Os números inventados das prévias da landing page, os mesmos do design do dono. Nunca vêm de conta nenhuma: a página
 * é pública e não lê dado.
 */
export const NORMAL_DAY = 192;

type CalendarKind = "early" | "logged" | "weekend" | "today" | "planned";

interface CalendarCell {
  date: number;
  kind: CalendarKind;
  value: number | null;
}

const WORKED = [178, 192, 97, 198, 120, 97, 169, 182, 228, 202, 204, 227, 200, 210];
const TODAY_INDEX = 23;
const CYCLE_START_INDEX = 3;

/** Quatro semanas, de 23/11 a 20/12: o ciclo começa no dia 26, hoje é 16/12. */
export const BIG_CALENDAR: readonly CalendarCell[] = (() => {
  const cells: CalendarCell[] = [];
  let worked = 0;
  for (let index = 0; index < 28; index++) {
    const date = index < 8 ? 23 + index : index - 7;
    const isWeekend = index % 7 >= 5;
    let kind: CalendarKind = "logged";
    if (isWeekend) kind = "weekend";
    else if (index === TODAY_INDEX) kind = "today";
    else if (index > TODAY_INDEX) kind = "planned";
    else if (index < CYCLE_START_INDEX) kind = "early";
    const value = kind === "logged" ? (WORKED[worked++] ?? null) : null;
    cells.push({ date, kind, value });
  }
  return cells;
})();

export const LANDING_BILLS = [
  { name: "Contas da casa", kind: "fixo", value: "R$ 2.000,00", isPaid: false },
  { name: "Dentista", kind: "parcela 1 de 4", value: "R$ 191,25", isPaid: false },
  { name: "Saúde", kind: "fixo", value: "R$ 100,00", isPaid: false },
  { name: "MEI", kind: "fixo", value: "R$ 90,00", isPaid: true },
] as const;

export const INSTALLMENTS = [
  { name: "Dentista", end: "até mar/27", total: 4, paid: 1 },
  { name: "Computador", end: "até jul/27", total: 12, paid: 4 },
  { name: "Academia", end: "até out/27", total: 11, paid: 0 },
] as const;

const MONTH_NAMES = ["dez", "jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov"];
const SURPLUS = [1091, 1207, 1591, 1015, 1398, 1590, 1782, 1206, 1889, 1697, 1505, 1993];
const MONTH_INSTALLMENTS = [402, 402, 402, 211, 211, 211, 211, 104, 104, 104, 0, 0];
const FIXED = 2423;

export const FORECAST_MONTHS = MONTH_NAMES.map((name, index) => ({
  name,
  fixed: FIXED,
  installments: MONTH_INSTALLMENTS[index] ?? 0,
  surplus: SURPLUS[index] ?? 0,
}));
