import { z } from "zod";

import { isMonthKey } from "@/lib/month";

export const DEFAULT_CDI_RATE = 13.65;
export const DEFAULT_CDI_PERCENT = 115;

const monthKeySchema = z.string().refine(isMonthKey, "Mês inválido");
const nameSchema = z.string().trim().min(1, "Dê um nome para o valor").max(60, "Use no máximo 60 caracteres");
const amountSchema = z.number().positive("Informe um valor maior que zero");

export const yieldSettingsSchema = z.object({
  cdiRate: z.number().positive("Informe o CDI ao ano").max(100, "O CDI vai até 100% ao ano"),
  cdiPercent: z.number().positive("Informe quanto do CDI rende").max(1000, "Use no máximo 1000% do CDI"),
});

export type YieldSettingsInput = z.infer<typeof yieldSettingsSchema>;

const investmentSchema = z.object({
  id: z.string(),
  name: nameSchema,
  /** Quanto havia no começo do mês ("YYYY-MM"); vale dali até o próximo valor informado. */
  balances: z
    .record(monthKeySchema, z.number().min(0))
    .refine((balances) => Object.keys(balances).length > 0, "Valor sem mês"),
});

export const portfolioSchema = z.object({
  cdiRate: yieldSettingsSchema.shape.cdiRate.default(DEFAULT_CDI_RATE),
  cdiPercent: yieldSettingsSchema.shape.cdiPercent.default(DEFAULT_CDI_PERCENT),
  items: z.array(investmentSchema).default([]),
});

export const EMPTY_PORTFOLIO: z.infer<typeof portfolioSchema> = {
  cdiRate: DEFAULT_CDI_RATE,
  cdiPercent: DEFAULT_CDI_PERCENT,
  items: [],
};

export const investmentInputSchema = z.object({
  month: monthKeySchema,
  name: nameSchema,
  amount: amountSchema,
});

export type InvestmentInput = z.infer<typeof investmentInputSchema>;
