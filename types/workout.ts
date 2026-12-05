import type { z } from "zod";

import type { MEASURE_KEYS, workoutSchema } from "@/schemas/workout.schema";

export type Workout = z.infer<typeof workoutSchema>;

/** O que se fez num exercício num dia: a carga e as repetições (ao menos uma das duas). */
export type WorkoutLogEntry = Workout["logs"][string][string];

/** Os registros de um exercício, por data "YYYY-MM-DD". */
export type ExerciseLog = Workout["logs"][string];

export type MeasureKey = (typeof MEASURE_KEYS)[number];

/** As medidas de um dia. */
export type DayMeasures = Workout["measures"][string];

/** Um ponto de uma série no tempo. */
export interface SeriesPoint {
  date: string;
  value: number;
  /** Repetições feitas nessa carga, quando há. */
  reps: number | null;
}

/** A sugestão de subir a carga: o topo da faixa foi batido na última carga registrada. */
export interface LoadHint {
  kg: number;
  reps: number;
  /** O aumento sugerido, já em kg e arredondado para 0,5. */
  from: number;
  to: number;
  /** Foi hoje: a sugestão vale para a próxima sessão. */
  isToday: boolean;
}

/** Um dia de treino no registro: o que foi feito, na ordem do plano. */
export interface HistoryDay {
  date: string;
  /** A sessão do primeiro exercício do dia. */
  session: string;
  lines: { id: string; name: string; entry: WorkoutLogEntry }[];
}
