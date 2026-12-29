/** Ativos de mercado: ações, FIIs, ETFs, Tesouro Direto, criptoativos e ativos internacionais, com as compras e vendas de cada um. */
import { z } from "zod";

import { isDateValue, isMonthKey } from "@/lib/month";

export const ASSET_CLASSES = ["stock", "fii", "etf", "treasury", "crypto", "international"] as const;

/** O que é um ativo da classe "internacional": ação ou ETF do exterior, ou um BDR. Só rótulo: a classe não muda. */
export const INTERNATIONAL_KINDS = ["stock", "etf", "bdr"] as const;

/** Ações, FIIs e ETFs da B3: quatro letras ou números e um ou dois dígitos (PETR4, MXRF11, B5P211). */
const TICKER_PATTERN = /^[A-Z0-9]{4}\d{1,2}$/;

/** Criptoativos: a sigla da moeda, como BTC, ETH ou USDT. */
const CRYPTO_PATTERN = /^[A-Z0-9]{2,10}$/;

/** Ativos do exterior: o código da bolsa de lá (VOO, AAPL, BRK.B) ou o de um BDR (AAPL34). */
const INTERNATIONAL_PATTERN = /^[A-Z0-9][A-Z0-9.-]{0,9}$/;

interface TickerRule {
  pattern: RegExp;
  message: string;
}

/** O código aceito em cada categoria. O Tesouro não tem: o nome do título é livre. */
const TICKER_RULES = {
  stock: { pattern: TICKER_PATTERN, message: "Use o código da B3, como PETR4 ou MXRF11" },
  fii: { pattern: TICKER_PATTERN, message: "Use o código da B3, como PETR4 ou MXRF11" },
  etf: { pattern: TICKER_PATTERN, message: "Use o código da B3, como PETR4 ou MXRF11" },
  crypto: { pattern: CRYPTO_PATTERN, message: "Use a sigla da moeda, como BTC ou ETH" },
  international: { pattern: INTERNATIONAL_PATTERN, message: "Use o código do ativo, como VOO ou AAPL" },
} as const satisfies Record<Exclude<(typeof ASSET_CLASSES)[number], "treasury">, TickerRule>;

export function getTickerRule(assetClass: (typeof ASSET_CLASSES)[number]): TickerRule | null {
  return assetClass === "treasury" ? null : TICKER_RULES[assetClass];
}

/** O exterior não tem preço automático: ele é digitado, já em reais. */
export const isManualClass = (assetClass: (typeof ASSET_CLASSES)[number]) => assetClass === "international";

/** Só o que é da B3 tem proventos buscados. */
export const hasFetchedDividends = (assetClass: (typeof ASSET_CLASSES)[number]) =>
  assetClass === "stock" || assetClass === "fii" || assetClass === "etf";

export const MAX_NAME_LENGTH = 60;

const assetClassSchema = z.enum(ASSET_CLASSES);
const internationalKindSchema = z.enum(INTERNATIONAL_KINDS);
const monthKeySchema = z.string().refine(isMonthKey, "Mês inválido");
const dateSchema = z.string().refine(isDateValue, "Data inválida");
const nameSchema = z.string().trim().min(1, "Informe o código ou o nome").max(MAX_NAME_LENGTH, `Use no máximo ${MAX_NAME_LENGTH} caracteres`);
const quantitySchema = z.number().positive("Informe a quantidade").max(1e9, "Quantidade alta demais");
const priceSchema = z.number().positive("Informe o preço").max(1e9, "Preço alto demais");

const operationSchema = z.object({
  id: z.string(),
  date: dateSchema,
  type: z.enum(["buy", "sell"]),
  quantity: quantitySchema,
  /** Preço de cada unidade na operação. */
  price: priceSchema,
});

export const assetSchema = z.object({
  id: z.string(),
  assetClass: assetClassSchema,
  /** O código na B3; no Tesouro, o nome do título; em cripto, a sigla (BTC); no exterior, o código de lá. */
  ticker: nameSchema,
  /** Só nos internacionais; `null` nos demais e nos cadastrados antes de existir. O default deixa o backup antigo valer. */
  internationalKind: internationalKindSchema.nullable().default(null),
  operations: z.array(operationSchema).min(1, "Ativo sem operações"),
  /** Preço digitado, para o que não tem preço automático (exterior) ou enquanto ele não vem. */
  manualPrice: z.object({ price: priceSchema, date: dateSchema }).nullable(),
  /** Proventos anotados à mão: o total do ativo no mês, no lugar do que a brapi informar. */
  manualDividends: z.record(monthKeySchema, z.number().positive()),
});

export const assetsSchema = z.array(assetSchema);

export const operationInputSchema = operationSchema.omit({ id: true });

export type OperationInput = z.infer<typeof operationInputSchema>;

export const assetInputSchema = z
  .object({
    assetClass: assetClassSchema,
    ticker: nameSchema,
    internationalKind: internationalKindSchema.nullable().default(null),
    operation: operationInputSchema,
  })
  .transform((input) => ({
    ...input,
    ticker: input.assetClass === "treasury" ? input.ticker : input.ticker.toUpperCase(),
    // O tipo só existe nos internacionais.
    internationalKind: input.assetClass === "international" ? input.internationalKind : null,
  }))
  .superRefine((input, context) => {
    const rule = getTickerRule(input.assetClass);
    if (!rule || rule.pattern.test(input.ticker)) return;
    context.addIssue({ code: "custom", path: ["ticker"], message: rule.message });
  });

export type AssetInput = z.infer<typeof assetInputSchema>;

export const manualPriceInputSchema = z.object({ price: priceSchema.nullable(), date: dateSchema });

export const manualDividendInputSchema = z.object({
  assetId: z.string().min(1, "Escolha o ativo"),
  month: monthKeySchema,
  /** Zero apaga a anotação do mês. */
  amount: z.number().min(0).max(1e9, "Valor alto demais"),
});

export type ManualDividendInput = z.infer<typeof manualDividendInputSchema>;
