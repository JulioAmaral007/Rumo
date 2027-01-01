import * as assetRepository from "@/repositories/asset.repository";
import * as backupRepository from "@/repositories/backup.repository";
import * as expenseRepository from "@/repositories/expense.repository";
import * as houseRepository from "@/repositories/house.repository";
import * as incomeRepository from "@/repositories/income.repository";
import * as investmentRepository from "@/repositories/investment.repository";
import * as priceHistoryRepository from "@/repositories/price-history.repository";
import * as suggestionRepository from "@/repositories/suggestion.repository";
import * as workoutRepository from "@/repositories/workout.repository";
import { backupFileSchema, type BackupFile } from "@/schemas/backup.schema";

export function createBackup(): BackupFile {
  return {
    app: "rumo",
    version: 3,
    exportedAt: new Date().toISOString(),
    expenses: expenseRepository.readAllExpenses(),
    income: incomeRepository.readIncome(),
    investments: investmentRepository.readPortfolio(),
    assets: assetRepository.readAssets(),
    workout: workoutRepository.readWorkout(),
    suggestions: suggestionRepository.readSuggestions(),
    // Sem a tabela no banco não há o que levar, e o campo fica de fora do arquivo.
    priceHistory: priceHistoryRepository.readPriceHistory() ?? undefined,
    house: houseRepository.readOwnHouse(),
  };
}

/** Valida o texto do arquivo e, se for um backup do Rumo, substitui os dados atuais por ele. */
export async function restoreBackup(text: string): Promise<{ error?: string }> {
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

  // Sem `investments`, `assets`, `workout`, `suggestions`, `priceHistory` ou `house` no arquivo, o banco mantém os atuais.
  await backupRepository.replaceAll(parsed.data);
  return {};
}
