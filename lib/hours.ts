/** Durações são guardadas em minutos inteiros, para a soma não acumular erro de casas decimais. */

export const MAX_DAY_MINUTES = 24 * 60;

/**
 * Lê o que foi digitado num campo de horas e devolve minutos: "4", "4:30", "4h30", "430" ou "4,5".
 * Campo vazio vale zero; `null` se não dá para entender.
 * O teclado numérico do celular não tem ":", por isso três ou quatro dígitos são hora e minutos.
 */
export function parseHoursInput(value: string): number | null {
  const text = value.replace(/\s/g, "").toLowerCase();
  if (text === "") return 0;

  const decimal = /^(\d{1,2})[,.](\d{1,2})h?$/.exec(text);
  if (decimal) return Math.round(Number(`${decimal[1]}.${decimal[2]}`) * 60);

  if (/^\d{1,2}$/.test(text)) return Number(text) * 60;

  const clock = /^(\d{1,2})[h:](\d{2})?$/.exec(text) ?? /^(\d{1,2})(\d{2})$/.exec(text);
  if (!clock) return null;
  const minutes = Number(clock[2] ?? 0);
  return minutes < 60 ? Number(clock[1]) * 60 + minutes : null;
}

/** Relógio do cronômetro: 8_107_000 ms → "02:15:07". */
export function formatClock(totalMs: number): string {
  const totalSeconds = Math.floor(Math.max(0, totalMs) / 1000);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${pad(Math.floor(totalSeconds / 3600))}:${pad(Math.floor((totalSeconds % 3600) / 60))}:${pad(totalSeconds % 60)}`;
}

/** 450 → "7h30"; 480 → "8h". */
export function formatHours(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return minutes === 0 ? `${hours}h` : `${hours}h${String(minutes).padStart(2, "0")}`;
}
