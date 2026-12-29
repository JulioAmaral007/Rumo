import type { z } from "zod";

import type { dayPricesSchema, priceHistorySchema } from "@/schemas/price-history.schema";

export type DayPrices = z.infer<typeof dayPricesSchema>;

export type PriceHistory = z.infer<typeof priceHistorySchema>;
