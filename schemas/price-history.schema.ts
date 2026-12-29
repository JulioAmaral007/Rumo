import { z } from "zod";

import { isDateValue } from "@/lib/month";

/** O preço de cada ativo num dia, pelo código (ou pelo nome do título). */
export const dayPricesSchema = z.record(z.string().min(1), z.number().positive());

/** Os preços por dia, "YYYY-MM-DD". */
export const priceHistorySchema = z.record(z.string().refine(isDateValue, "Data inválida"), dayPricesSchema);

export const recordPricesSchema = z.object({
  date: z.string().refine(isDateValue, "Data inválida"),
  prices: dayPricesSchema,
});

export type RecordPricesInput = z.infer<typeof recordPricesSchema>;
