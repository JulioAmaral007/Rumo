import * as backupService from "@/services/backup.service";

export interface BackupActionState {
  error?: string;
}

/** JSON do backup (formatado), pronto para baixar. */
export function exportBackupAction(): string {
  return JSON.stringify(backupService.createBackup(), null, 2);
}

export function importBackupAction(text: string): BackupActionState {
  try {
    return backupService.restoreBackup(text);
  } catch {
    return { error: "Não foi possível importar o backup. Nada foi alterado, tente de novo." };
  }
}
