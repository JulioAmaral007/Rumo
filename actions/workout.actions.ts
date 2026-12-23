import { logEntryInputSchema, measuresInputSchema, workoutPlanSchema } from "@/schemas/workout.schema";
import type { LogEntryInput, MeasuresInput } from "@/schemas/workout.schema";
import * as workoutService from "@/services/workout.service";
import type { WorkoutPlan } from "@/types/workout";

interface WorkoutActionState {
  error?: string;
}

interface ImportActionState extends WorkoutActionState {
  /** Quantos registros de carga e em quantos dias entraram. */
  logs?: number;
  days?: number;
}

const SAVE_ERROR = "Não foi possível salvar. Confira a internet e tente de novo.";

async function save(write: () => Promise<void>): Promise<WorkoutActionState> {
  try {
    await write();
    return {};
  } catch (error: unknown) {
    console.error("[action:workout]", error);
    return { error: SAVE_ERROR };
  }
}

/** As séries e a anotação de um exercício no dia; sem nenhuma das duas, o registro é apagado. */
export async function saveLogEntryAction(input: LogEntryInput): Promise<WorkoutActionState> {
  const parsed = logEntryInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };

  return save(() => workoutService.saveEntry(parsed.data));
}

/** A semana e as fichas inteiras: cada mudança grava o plano como ficou. */
export async function savePlanAction(plan: WorkoutPlan): Promise<WorkoutActionState> {
  const parsed = workoutPlanSchema.safeParse(plan);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };

  return save(() => workoutService.savePlan(parsed.data));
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
  } catch (error: unknown) {
    console.error("[action:workout-import]", error);
    return { error: "Não foi possível importar. Nada foi alterado, tente de novo." };
  }
}
