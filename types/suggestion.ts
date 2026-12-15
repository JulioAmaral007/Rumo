import type { z } from "zod";

import type { SUGGESTION_KINDS, suggestionBatchSchema, suggestionSchema, suggestionsSchema } from "@/schemas/suggestion.schema";

export type SuggestionKind = (typeof SUGGESTION_KINDS)[number];

/** Um candidato de compra, para estudar: ação, FII, ETF ou renda fixa. */
export type Suggestion = z.output<typeof suggestionSchema>;

/** Ação, FII e ETF: têm código e cotação. */
export type PricedSuggestion = Extract<Suggestion, { ticker: string }>;

export type FixedIncomeSuggestion = Extract<Suggestion, { kind: "fixed" }>;

/** A pesquisa de um mês. */
export type SuggestionBatch = z.output<typeof suggestionBatchSchema>;

/** A pesquisa de cada mês ("YYYY-MM"). */
export type Suggestions = z.output<typeof suggestionsSchema>;
