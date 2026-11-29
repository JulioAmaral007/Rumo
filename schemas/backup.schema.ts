import { z } from "zod";

import { assetsSchema } from "./asset.schema";
import { storedExpensesSchema } from "./expense.schema";
import { EMPTY_INCOME, incomeSchema } from "./income.schema";
import { portfolioSchema } from "./investment.schema";

/** Versão 3: salário, gastos e valores guardados. As versões 1 e 2 são do app antigo e não são aceitas. */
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
});

export type BackupFile = z.output<typeof backupFileSchema>;
