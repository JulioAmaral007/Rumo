/** Os preços de Tesouro e cripto: o que o app lê das fontes e os parâmetros da rota `/api/prices`. */
import { z } from "zod";

import { getTickerRule, MAX_NAME_LENGTH } from "@/schemas/asset.schema";

/** Mercado Bitcoin: os valores vêm em texto, e a data em segundos. */
export const mercadoBitcoinSchema = z.array(
  z.object({
    pair: z.string(),
    last: z.coerce.number(),
    open: z.coerce.number().nullish(),
    date: z.number().nullish(),
  })
);

/** CoinGecko: um objeto por sigla, em minúsculas. */
export const coinGeckoSchema = z.record(
  z.string(),
  z.object({
    brl: z.number().nullish(),
    brl_24h_change: z.number().nullish(),
    last_updated_at: z.number().nullish(),
  })
);

const treasuryRowSchema = z.object({
  /** "Tesouro IPCA+ 2035". */
  treasuryBondName: z.string().nullish(),
  /** "2035-05-15T00:00". */
  maturityDate: z.string().nullish(),
  /** "2026-12-28T18:00:03.967", no horário de Brasília. */
  lastMarketPricingDate: z.string().nullish(),
  unitaryRedemptionValue: z.number().nullish(),
});

export type TreasuryRow = z.infer<typeof treasuryRowSchema>;

/** Site do Tesouro Direto: uma lista por família de títulos (`TesouroLegado`, `Tesouro24x7`). */
export const treasurySiteSchema = z.record(z.string(), z.array(treasuryRowSchema));

const MAX_ITEMS = 50;

/** `?treasury=Tesouro Selic 2029&treasury=…`: um parâmetro por título, porque o nome é livre. `null` se for inválido. */
export function parseBondNames(values: string[]): string[] | null {
  const names = [...new Set(values)];
  return names.length <= MAX_ITEMS && names.every((name) => name !== "" && name.length <= MAX_NAME_LENGTH) ? names : null;
}

/** `?crypto=BTC,ETH`. `null` se algum não for uma sigla. */
export function parseCoins(value: string | null): string[] | null {
  const coins = [...new Set((value ?? "").split(",").filter(Boolean))];
  const pattern = getTickerRule("crypto")?.pattern;
  return coins.length <= MAX_ITEMS && coins.every((coin) => pattern?.test(coin)) ? coins : null;
}
