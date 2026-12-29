/** O que o app lê das APIs do Banco Central, e os parâmetros das rotas que as consultam. */
import { z } from "zod";

import { isDateValue } from "@/lib/month";

/** Uma série do SGS: `[{ "data": "24/12/2026", "valor": "0.050788" }]`, do mais antigo para o mais novo. */
export const seriesSchema = z.array(
  z
    .object({ data: z.string(), valor: z.string().min(1).pipe(z.coerce.number()) })
    .transform(({ data, valor }) => ({ date: data.split("/").reverse().join("-"), value: valor }))
    .refine(({ date }) => isDateValue(date), "Data inválida")
);

/** O CDI de um dia fica bem abaixo disto (em %); acima, a resposta não é a série esperada. */
const MAX_DAILY_RATE = 1;

export const cdiSeriesSchema = seriesSchema
  .refine((days) => days.every(({ value }) => value > 0 && value <= MAX_DAILY_RATE), "Não é a série do CDI")
  .transform((days) => days.map(({ date, value }) => ({ date, rate: value })));

export const focusSchema = z.object({
  value: z.array(z.object({ Data: z.string().refine(isDateValue), Mediana: z.number() })),
});

/** Antes do Plano Real, ou no futuro, não é um pedido do app. */
const FIRST_YEAR = 1994;

/** O ano desde quando buscar uma série. */
export function parseYear(value: string | null, currentYear: number): number | null {
  const parsed = z.coerce.number().int().min(FIRST_YEAR).max(currentYear).safeParse(value ?? undefined);
  return parsed.success ? parsed.data : null;
}

/** O real começou aqui: antes, a cotação é de outra moeda. */
const FIRST_REAL_DATE = "1994-07-01";

export function parseDollarDate(value: string | null, today: string): string | null {
  return value !== null && isDateValue(value) && value >= FIRST_REAL_DATE && value <= today ? value : null;
}
