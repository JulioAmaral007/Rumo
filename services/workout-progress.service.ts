/** O andamento da ficha do dia: as séries feitas, o tempo que falta e a carga levantada. Puro, nada é gravado. */
import type { SheetExercise, WorkoutSet } from "@/types/workout";

/** Quanto uma série leva, além do descanso: uma estimativa. */
const SECONDS_PER_SET = 45;
const MINUTES_STEP = 5;

export interface SheetProgress {
  done: number;
  planned: number;
  /** Arredondado de 5 em 5 minutos; 0 com a ficha completa. */
  minutesLeft: number;
  /** Carga × repetições de todas as séries do dia. */
  liftedKg: number;
}

export interface ProgressLine {
  exercise: Pick<SheetExercise, "sets" | "restSeconds">;
  entry: { sets: readonly WorkoutSet[] } | undefined;
}

/** As séries que contam no percurso: uma a mais que o previsto não adianta o próximo exercício. */
export function countDoneSets({ exercise, entry }: ProgressLine): number {
  return Math.min(entry?.sets.length ?? 0, exercise.sets);
}

export function getSheetProgress(lines: readonly ProgressLine[]): SheetProgress {
  let done = 0;
  let planned = 0;
  let seconds = 0;
  let liftedKg = 0;
  for (const line of lines) {
    const completed = countDoneSets(line);
    done += completed;
    planned += line.exercise.sets;
    seconds += (line.exercise.sets - completed) * (line.exercise.restSeconds + SECONDS_PER_SET);
    for (const { kg, reps } of line.entry?.sets ?? []) liftedKg += (kg ?? 0) * (reps ?? 0);
  }
  const minutes = Math.round(seconds / 60 / MINUTES_STEP) * MINUTES_STEP;
  // Faltando uma série curta, ainda falta: nunca zero antes do fim.
  return { done, planned, minutesLeft: seconds > 0 ? Math.max(MINUTES_STEP, minutes) : 0, liftedKg };
}
