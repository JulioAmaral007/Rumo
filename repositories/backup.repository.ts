import type { BackupFile } from "@/schemas/backup.schema";

import * as database from "./database";
import { dataStore } from "./data-store";

export async function replaceAll(backup: BackupFile): Promise<void> {
  await dataStore.replace(() => database.replaceData(backup));
}
