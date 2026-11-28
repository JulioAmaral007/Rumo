import { z } from "zod";

import { storedExpensesSchema } from "./expense.schema";
import { EMPTY_INCOME, incomeSchema } from "./income.schema";

/** Versão 3: salário, gastos fixos e parcelados. As versões 1 e 2 são do app antigo e não são aceitas. */
export const backupFileSchema = z.object({
  app: z.literal("rumo"),
  version: z.literal(3),
  exportedAt: z.string(),
  expenses: storedExpensesSchema,
  income: incomeSchema.default(EMPTY_INCOME),
});

export type BackupFile = z.output<typeof backupFileSchema>;
