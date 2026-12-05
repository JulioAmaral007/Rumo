import { logEntryInputSchema, measuresInputSchema } from "@/schemas/workout.schema";
import type { LogEntryInput, MeasuresInput } from "@/schemas/workout.schema";
import * as workoutService from "@/services/workout.service";

export interface WorkoutActionState {
  error?: string;
}

export interface ImportActionState extends WorkoutActionState {
  /** Quantos registros de carga e em quantos dias entraram. */
  logs?: number;
  days?: number;
}

const SAVE_ERROR = "Não foi possível salvar. Confira a internet e tente de novo.";

async function save(write: () => Promise<void>): Promise<WorkoutActionState> {
  try {
    await write();
    return {};
  } catch {
    return { error: SAVE_ERROR };
  }
}

/** A carga e as repetições de um exercício no dia; os dois vazios apagam o registro. */
export async function saveLogEntryAction(input: LogEntryInput): Promise<WorkoutActionState> {
  const parsed = logEntryInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };

  return save(() => workoutService.saveEntry(parsed.data));
}

/** As medidas do corpo do dia; as que não vêm são apagadas. */
export async function saveMeasuresAction(input: MeasuresInput): Promise<WorkoutActionState> {
  const parsed = measuresInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };

  return save(() => workoutService.saveMeasures(parsed.data));
}

export async function importLegacyWorkoutAction(text: string): Promise<ImportActionState> {
  try {
    return await workoutService.importLegacyBackup(text);
  } catch {
    return { error: "Não foi possível importar. Nada foi alterado, tente de novo." };
  }
}
