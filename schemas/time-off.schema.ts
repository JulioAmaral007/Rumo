import { z } from "zod";

import { daysBetweenDates, isDateValue } from "@/lib/month";

/** Um ano: cobre qualquer folga e evita gravar anos de dias por um erro na data. */
const MAX_TIME_OFF_DAYS = 366;

const dateSchema = z.string().refine(isDateValue, "Data inválida");

/** Do primeiro ao último dia da folga; um dia só tem as duas datas iguais. */
export const timeOffSchema = z
  .object({ start: dateSchema, end: dateSchema })
  .refine(({ start, end }) => end >= start, { path: ["end"], message: "O fim não pode ser antes do início" })
  .refine(({ start, end }) => daysBetweenDates(start, end) < MAX_TIME_OFF_DAYS, {
    path: ["end"],
    message: "Marque no máximo um ano por vez",
  });

export type TimeOffInput = z.infer<typeof timeOffSchema>;

export const timeOffDatesSchema = z.array(dateSchema).min(1, "Nenhuma folga para desmarcar");
