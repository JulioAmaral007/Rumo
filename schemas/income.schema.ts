import { z } from "zod";

import { MAX_DAY_MINUTES } from "@/lib/hours";
import { isDateValue } from "@/lib/month";
import type { Income } from "@/types/income";

import { EMPTY_PAY_CYCLE, payCycleSchema } from "./pay-cycle.schema";

const DEFAULT_HOURLY_RATE = 24;
const DEFAULT_HOURS_PER_DAY = 8;

const dateSchema = z.string().refine(isDateValue, "Data inválida");

export const workSettingsSchema = z.object({
  hourlyRate: z.number().positive("Informe quanto vale a sua hora"),
  hoursPerDay: z.number().positive("Informe as horas por dia").max(24, "Um dia tem no máximo 24 horas"),
});

export type WorkSettingsInput = z.infer<typeof workSettingsSchema>;

const DAY_LIMIT_MESSAGE = "Um dia tem no máximo 24 horas";

const minutesSchema = z
  .number()
  .int()
  .min(0, "As horas não podem ser negativas")
  .max(MAX_DAY_MINUTES, DAY_LIMIT_MESSAGE);

const workedHoursSchema = z.object({ morning: minutesSchema, afternoon: minutesSchema });

/** Campos do previsto digitado à mão (versão anterior) são descartados na leitura. */
export const incomeSchema = z.object({
  hourlyRate: workSettingsSchema.shape.hourlyRate.default(DEFAULT_HOURLY_RATE),
  hoursPerDay: workSettingsSchema.shape.hoursPerDay.default(DEFAULT_HOURS_PER_DAY),
  /** Quanto foi ganho em cada dia ("YYYY-MM-DD"); zero = não trabalhou. */
  daily: z.record(dateSchema, z.number().min(0)).default({}),
  /** As horas de cada dia lançado; dias antigos, lançados em valor, não têm. */
  hours: z.record(dateSchema, workedHoursSchema).default({}),
  /** Opcional no backup: um arquivo antigo, sem ele, mantém o ciclo configurado. */
  payCycle: payCycleSchema.optional(),
});

export const EMPTY_INCOME: Income = {
  hourlyRate: DEFAULT_HOURLY_RATE,
  hoursPerDay: DEFAULT_HOURS_PER_DAY,
  daily: {},
  hours: {},
  payCycle: EMPTY_PAY_CYCLE,
};

/** O lançamento de um dia são as horas; o valor é calculado. Zero e zero = não trabalhou. */
export const dailyHoursSchema = workedHoursSchema
  .extend({ date: dateSchema })
  .refine(({ morning, afternoon }) => morning + afternoon <= MAX_DAY_MINUTES, DAY_LIMIT_MESSAGE);

export type DailyHoursInput = z.infer<typeof dailyHoursSchema>;
