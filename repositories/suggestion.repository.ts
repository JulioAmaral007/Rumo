import type { MonthKey } from "@/types/month";
import type { SuggestionBatch, Suggestions } from "@/types/suggestion";

import * as database from "./database";
import { dataStore } from "./data-store";

export function readSuggestions(): Suggestions {
  return dataStore.getData().suggestions;
}

/** Grava a pesquisa do mês, no lugar da que havia. */
export async function saveBatch(month: MonthKey, batch: SuggestionBatch): Promise<void> {
  await dataStore.write(
    (data) => ({ ...data, suggestions: { ...data.suggestions, [month]: batch } }),
    () => database.upsertSuggestionBatch(month, batch)
  );
}
