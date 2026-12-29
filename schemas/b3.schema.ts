/** O que o app lê do site da B3 (não documentado): qualquer campo pode faltar, e um buraco não derruba os outros. */
import { z } from "zod";

const text = z.string().nullish();

const cashDividendSchema = z.object({
  isinCode: text,
  label: text,
  /** "0,36193960000". */
  rate: text,
  /** "21/12/2026": a data-com. */
  lastDatePrior: text,
  /** "31/12/9999" quando ainda não há data. */
  paymentDate: text,
});

export type RawCashDividend = z.infer<typeof cashDividendSchema>;

const listingSchema = z.object({ cashDividends: z.array(cashDividendSchema) });

/** A empresa vem dentro de uma lista de um item. */
export const companyResponseSchema = z.array(listingSchema).min(1);

export const fundResponseSchema = listingSchema;

/** Os proventos guardados por ticker (`brapi_cache`, chave `b3:MXRF11`), já no formato do app. */
export const storedDividendsSchema = z.array(
  z.object({
    symbol: z.string(),
    label: z.string(),
    rate: z.number().positive(),
    recordDate: z.string().nullable(),
    paymentDate: z.string().nullable(),
  })
);
