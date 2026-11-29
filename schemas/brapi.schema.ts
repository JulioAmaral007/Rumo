/**
 * O que o app lê das respostas da brapi. O contrato (https://brapi.dev/openapi.json) marca quase tudo como
 * obrigatório, mas aqui qualquer campo de dado pode vir `null` ou faltar: um buraco num ativo não derruba os outros.
 */
import { z } from "zod";

const text = z.string().nullish();
const number = z.number().nullish();

export const quoteResponseSchema = z.object({
  results: z.array(
    z.object({
      requestedSymbol: text,
      symbol: z.string(),
      data: z
        .object({
          shortName: text,
          longName: text,
          regularMarketPrice: number,
          regularMarketChangePercent: number,
          regularMarketTime: text,
        })
        .nullish(),
    })
  ),
});

const dividendSchema = z.object({
  label: text,
  rate: number,
  /** O valor pago na data, sem ajuste por desdobramentos; é o que vale para a renda recebida. */
  rawRate: number,
  lastDatePrior: text,
  paymentDate: text,
});

export type RawDividend = z.infer<typeof dividendSchema>;

export const stockDividendsResponseSchema = z.object({
  results: z.array(
    z.object({
      requestedSymbol: text,
      symbol: z.string(),
      data: z.object({ cashDividends: z.array(dividendSchema).nullish() }).nullish(),
    })
  ),
});

/** FIIs e fundos (ETFs) respondem com a mesma lista; só os fundos são paginados. */
export const fundDividendsResponseSchema = z.object({
  dividends: z.array(dividendSchema.extend({ symbol: z.string() })),
  pagination: z.object({ hasNextPage: z.boolean().nullish() }).nullish(),
});
