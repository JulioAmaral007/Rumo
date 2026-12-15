import { z } from "zod";

import { isDateValue, isMonthKey } from "@/lib/month";

export const SUGGESTION_KINDS = ["stock", "fii", "etf", "fixed"] as const;

/** O "top 5" de cada classe: a pesquisa traz no máximo isto de cada uma. */
export const MAX_PER_KIND = 5;

const MAX_MONEY = 1_000_000;

const shortText = (max: number) => z.string().trim().min(1).max(max);
const dateSchema = z.string().refine(isDateValue, "Data inválida");
const optionalMoney = z.number().min(0).max(MAX_MONEY).nullable().default(null);
/** LPA e VPA podem ser negativos (prejuízo, patrimônio negativo): o preço teto trata isso. */
const signedPerShare = z.number().min(-MAX_MONEY).max(MAX_MONEY).nullable().default(null);

/** Números de apoio que não entram em conta nenhuma (P/VP, yield, taxa de administração...), só aparecem no card. */
const factSchema = z.object({ label: shortText(30), value: shortText(40) });

const commonShape = {
  name: shortText(80),
  /** Por que entrou na lista. */
  reason: shortText(500),
  /** O que pode dar errado. */
  risks: shortText(400),
  facts: z.array(factSchema).max(6).default([]),
  /** De onde vieram os números (nome do site ou endereço), para conferir antes de comprar. */
  sources: z.array(shortText(200)).max(4).default([]),
};

const pricedShape = {
  ...commonShape,
  ticker: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{4,8}$/, "Código inválido"),
  price: z.number().positive().max(MAX_MONEY),
  /** Dividendos e JCP (ou rendimentos) por ação ou cota nos últimos 12 meses, brutos. */
  dividends: optionalMoney,
  eps: signedPerShare,
  bvps: signedPerShare,
};

const pricedSuggestionSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("stock"), ...pricedShape }),
  z.object({ kind: z.literal("fii"), ...pricedShape }),
  z.object({ kind: z.literal("etf"), ...pricedShape }),
]);

const fixedSuggestionSchema = z.object({
  kind: z.literal("fixed"),
  ...commonShape,
  /** CDB, LCI, LCA, Tesouro, debênture... */
  instrument: shortText(30),
  issuer: shortText(60),
  /** A remuneração como é anunciada: "110% do CDI", "IPCA + 7,2%". */
  rate: shortText(40),
  maturity: shortText(40),
  liquidity: shortText(40),
});

export const suggestionSchema = z.union([pricedSuggestionSchema, fixedSuggestionSchema]);

function suggestionKey(item: z.output<typeof suggestionSchema>): string {
  return `${item.kind}:${"ticker" in item ? item.ticker : item.name}`;
}

/** No máximo cinco por classe e nenhum repetido. */
function hasValidItems({ items }: { items: z.output<typeof suggestionSchema>[] }): boolean {
  const perKind = new Map<string, number>();
  for (const item of items) perKind.set(item.kind, (perKind.get(item.kind) ?? 0) + 1);
  const isWithinLimit = [...perKind.values()].every((count) => count <= MAX_PER_KIND);
  return isWithinLimit && new Set(items.map(suggestionKey)).size === items.length;
}

const batchFields = {
  /** O dia em que a pesquisa foi feita: os preços e os números valem dessa data. */
  researchedAt: dateSchema,
  items: z.array(suggestionSchema).max(MAX_PER_KIND * SUGGESTION_KINDS.length),
};
const ITEMS_MESSAGE = "No máximo cinco por classe, sem repetir";

/** A pesquisa de um mês. */
export const suggestionBatchSchema = z.object(batchFields).refine(hasValidItems, ITEMS_MESSAGE);

/** Tudo o que há guardado: a pesquisa de cada mês ("YYYY-MM"). */
export const suggestionsSchema = z.record(
  z.string().refine(isMonthKey, "Mês inválido"),
  suggestionBatchSchema
);

export const EMPTY_SUGGESTIONS: z.infer<typeof suggestionsSchema> = {};

/** O arquivo da pesquisa do mês, o que se importa em Configurações. */
export const suggestionFileSchema = z
  .object({
    app: z.literal("rumo-suggestions"),
    version: z.literal(1),
    month: z.string().refine(isMonthKey, "Mês inválido"),
    ...batchFields,
  })
  .refine(hasValidItems, ITEMS_MESSAGE);

export type SuggestionFile = z.output<typeof suggestionFileSchema>;
