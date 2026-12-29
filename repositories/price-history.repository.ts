import type { DayPrices, PriceHistory } from "@/types/price-history";

import * as database from "./database";
import { dataStore } from "./data-store";

/** `null` enquanto o banco não tem a tabela (`supabase/add-price-history.sql`). */
export function readPriceHistory(): PriceHistory | null {
  return dataStore.getData().priceHistory;
}

/** Grava os preços do dia, no lugar dos que havia. */
export async function savePrices(date: string, prices: DayPrices): Promise<void> {
  await dataStore.write(
    (data) => ({ ...data, priceHistory: { ...data.priceHistory, [date]: prices } }),
    () => database.upsertPrices(date, prices)
  );
}
