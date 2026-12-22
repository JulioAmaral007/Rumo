import { addDaysToDate } from "@/lib/month";

/**
 * Feriados nacionais de data fixa, por "MM-DD". Carnaval e Corpus Christi são ponto facultativo e ficam de fora,
 * como os estaduais e municipais.
 */
const FIXED_HOLIDAYS: Record<string, string> = {
  "01-01": "Confraternização Universal",
  "04-21": "Tiradentes",
  "05-01": "Dia do Trabalho",
  "09-07": "Independência",
  "10-12": "Nossa Senhora Aparecida",
  "11-02": "Finados",
  "11-15": "Proclamação da República",
  "11-20": "Consciência Negra",
  "12-25": "Natal",
};

/** O domingo de Páscoa do ano, "YYYY-MM-DD" (algoritmo gregoriano anônimo). */
function getEasterDate(year: number): string {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** O nome do feriado nacional da data, ou `null`. A Sexta-feira Santa é a única móvel da lista. */
export function getHolidayName(date: string): string | null {
  const goodFriday = addDaysToDate(getEasterDate(Number(date.slice(0, 4))), -2);
  return date === goodFriday ? "Sexta-feira Santa" : (FIXED_HOLIDAYS[date.slice(5)] ?? null);
}
