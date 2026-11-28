import { z } from "zod";

import { isDateValue } from "@/lib/month";

export const DEFAULT_HOURLY_RATE = 24;
export const DEFAULT_HOURS_PER_DAY = 8;

const dateSchema = z.string().refine(isDateValue, "Data inválida");

export const workSettingsSchema = z.object({
  hourlyRate: z.number().positive("Informe quanto vale a sua hora"),
  hoursPerDay: z.number().positive("Informe as horas por dia").max(24, "Um dia tem no máximo 24 horas"),
});

export type WorkSettingsInput = z.infer<typeof workSettingsSchema>;

/** Campos do previsto digitado à mão (versão anterior) são descartados na leitura. */
export const incomeSchema = z.object({
  hourlyRate: workSettingsSchema.shape.hourlyRate.default(DEFAULT_HOURLY_RATE),
  hoursPerDay: workSettingsSchema.shape.hoursPerDay.default(DEFAULT_HOURS_PER_DAY),
  /** Quanto foi ganho em cada dia ("YYYY-MM-DD"); zero = não trabalhou. */
  daily: z.record(dateSchema, z.number().min(0)).default({}),
});

export const EMPTY_INCOME: z.infer<typeof incomeSchema> = {
  hourlyRate: DEFAULT_HOURLY_RATE,
  hoursPerDay: DEFAULT_HOURS_PER_DAY,
  daily: {},
};

export const dailyEarningSchema = z.object({
  date: dateSchema,
  amount: z.number().min(0, "O valor não pode ser negativo"),
});

export type DailyEarningInput = z.infer<typeof dailyEarningSchema>;
