import type { AppData } from "@/types/app-data";
import type { DayMeasures, Workout, WorkoutLogEntry, WorkoutPlan } from "@/types/workout";

import * as database from "./database";
import { dataStore } from "./data-store";

export function readWorkout(): Workout {
  return dataStore.getData().workout;
}

/** O que `workout` fica depois de gravar (ou, com `null`, apagar) o registro de um exercício num dia. */
function withLogEntry(workout: Workout, exercise: string, day: string, entry: WorkoutLogEntry | null): Workout {
  const days = { ...workout.logs[exercise] };
  if (entry) days[day] = entry;
  else delete days[day];

  const logs = { ...workout.logs, [exercise]: days };
  // Sem nenhum dia, o exercício sai do mapa: o banco também não tem linha nenhuma dele.
  if (Object.keys(days).length === 0) delete logs[exercise];
  return { ...workout, logs };
}

function withMeasures(workout: Workout, day: string, values: DayMeasures | null): Workout {
  const measures = { ...workout.measures };
  if (values) measures[day] = values;
  else delete measures[day];
  return { ...workout, measures };
}

function withWorkout(data: AppData, workout: Workout): AppData {
  return { ...data, workout };
}

/** Grava o que se fez num exercício no dia; `null` apaga o registro. */
export async function saveLogEntry(exercise: string, day: string, entry: WorkoutLogEntry | null): Promise<void> {
  await dataStore.write(
    (data) => withWorkout(data, withLogEntry(data.workout, exercise, day, entry)),
    () => (entry ? database.upsertWorkoutLog(exercise, day, entry) : database.deleteWorkoutLog(exercise, day))
  );
}

/** Grava a semana e as fichas, no lugar das que havia. */
export async function savePlan(plan: WorkoutPlan): Promise<void> {
  await dataStore.write(
    (data) => withWorkout(data, { ...data.workout, plan }),
    () => database.saveWorkoutPlan(plan)
  );
}

/** Grava as medidas do dia, no lugar das que havia; `null` apaga o dia. */
export async function saveDayMeasures(day: string, values: DayMeasures | null): Promise<void> {
  await dataStore.write(
    (data) => withWorkout(data, withMeasures(data.workout, day, values)),
    () => (values ? database.upsertBodyMeasures(day, values) : database.deleteBodyMeasures(day))
  );
}

/** Junta registros e medidas aos que já existem (os do mesmo exercício e dia são trocados). */
export async function mergeWorkout(
  logs: { exercise: string; day: string; entry: WorkoutLogEntry }[],
  measures: { day: string; values: DayMeasures }[]
): Promise<void> {
  await dataStore.write(
    (data) => {
      let workout = data.workout;
      for (const { exercise, day, entry } of logs) workout = withLogEntry(workout, exercise, day, entry);
      for (const { day, values } of measures) workout = withMeasures(workout, day, values);
      return withWorkout(data, workout);
    },
    () => database.upsertWorkoutBatch(logs, measures)
  );
}
