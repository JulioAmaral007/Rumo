import * as expenseRepository from "@/repositories/expense.repository";
import * as incomeRepository from "@/repositories/income.repository";
import { backupFileSchema, type BackupFile } from "@/schemas/backup.schema";

export function createBackup(): BackupFile {
  return {
    app: "rumo",
    version: 3,
    exportedAt: new Date().toISOString(),
    expenses: expenseRepository.readAllExpenses(),
    income: incomeRepository.readIncome(),
  };
}

/** Valida o texto do arquivo e, se for um backup do Rumo, substitui os dados atuais por ele. */
export function restoreBackup(text: string): { error?: string } {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { error: "O arquivo não é um JSON válido." };
  }

  const parsed = backupFileSchema.safeParse(json);
  if (!parsed.success) {
    return { error: "O arquivo não é um backup desta versão do Rumo ou está com dados inválidos." };
  }

  expenseRepository.replaceAllExpenses(parsed.data.expenses);
  incomeRepository.saveIncome(parsed.data.income);
  return {};
}
