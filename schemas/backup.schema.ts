import { z } from "zod";

import { assetsSchema } from "./asset.schema";
import { storedExpensesSchema } from "./expense.schema";
import { houseSchema } from "./house.schema";
import { EMPTY_INCOME, incomeSchema } from "./income.schema";
import { portfolioSchema } from "./investment.schema";
import { priceHistorySchema } from "./price-history.schema";
import { suggestionsSchema } from "./suggestion.schema";
import { workoutSchema } from "./workout.schema";

/** Versão 3: salário, gastos, valores guardados, ativos e treinos. As versões 1 e 2 são do app antigo e não são aceitas. */
export const backupFileSchema = z.object({
  app: z.literal("rumo"),
  version: z.literal(3),
  exportedAt: z.string(),
  expenses: storedExpensesSchema,
  income: incomeSchema.default(EMPTY_INCOME),
  /** Backups anteriores aos valores guardados não têm este campo: na importação, os atuais ficam. */
  investments: portfolioSchema.optional(),
  /** Ações, FIIs, ETFs e Tesouro. Como acima: sem o campo, os atuais ficam. */
  assets: assetsSchema.optional(),
  /** Cargas dos treinos e medidas do corpo. Como acima: sem o campo, os atuais ficam. */
  workout: workoutSchema.optional(),
  /** A pesquisa mensal de sugestões de compra. Como acima: sem o campo, as atuais ficam. */
  suggestions: suggestionsSchema.optional(),
  /** O preço de cada ativo por dia. Como acima: sem o campo, o atual fica. */
  priceHistory: priceHistorySchema.optional(),
  /** A casa dividida. Como acima: sem o campo, a atual fica. */
  house: houseSchema.optional(),
});

export type BackupFile = z.output<typeof backupFileSchema>;
