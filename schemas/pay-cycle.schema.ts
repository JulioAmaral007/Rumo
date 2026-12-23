import { z } from "zod";

import { dateInMonth, isDateValue, shiftMonth } from "@/lib/month";

import { monthKeySchema } from "./expense.schema";

/** 31 vale como "último dia do mês": nos meses mais curtos o ciclo fecha no fim deles. */
export const MAX_CLOSING_DAY = 31;

const dateSchema = z.string().refine(isDateValue, "Informe uma data válida");

const closingDaySchema = z
  .number()
  .int()
  .min(1, "Escolha o dia do fechamento")
  .max(MAX_CLOSING_DAY, "Escolha o dia do fechamento");

export const payCycleSchema = z
  .object({
    /** Dia em que o ciclo fecha, a partir de cada mês. */
    closingDays: z.record(monthKeySchema, closingDaySchema).default({}),
    /** A data de fechamento própria de um ciclo só. */
    ends: z.record(monthKeySchema, dateSchema).default({}),
  })
  // É o que mantém os ciclos em ordem e sem se cruzar.
  .refine(
    ({ ends }) => Object.entries(ends).every(([month, end]) => end.startsWith(month)),
    "O ciclo de um mês fecha dentro dele"
  );

export const EMPTY_PAY_CYCLE: z.infer<typeof payCycleSchema> = { closingDays: {}, ends: {} };

export const closingDayInputSchema = z.object({ fromMonth: monthKeySchema, day: closingDaySchema });

export type ClosingDayInput = z.infer<typeof closingDayInputSchema>;

export const cycleDatesInputSchema = z
  .object({ month: monthKeySchema, start: dateSchema, end: dateSchema })
  .refine(
    ({ month, start }) => start > dateInMonth(shiftMonth(month, -1), 1) && start <= dateInMonth(month, 1),
    { path: ["start"], message: "O início vai do dia 2 do mês anterior ao dia 1º deste mês" }
  )
  .refine(({ month, end }) => end.startsWith(month), { path: ["end"], message: "O fim fica dentro do próprio mês" });

export type CycleDatesInput = z.infer<typeof cycleDatesInputSchema>;
