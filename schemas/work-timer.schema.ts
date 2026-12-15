import { z } from "zod";

const MINUTES_PER_DAY = 24 * 60;

/** O cronômetro do dia: a hora em que o período em curso começou (minutos desde a meia-noite), ou nenhuma. */
export const workTimerSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startMinute: z.number().int().min(0).lt(MINUTES_PER_DAY).nullable(),
});

export type WorkTimerState = z.infer<typeof workTimerSchema>;
