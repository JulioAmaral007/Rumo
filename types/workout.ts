import type { z } from "zod";

import type { Muscle } from "@/lib/workout/plan";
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

/** O que fazer no próximo treino de um exercício, pelo último registro. `isToday`: o registro é do dia na tela. */
export type ProgressAdvice =
  | {
      /** O topo da faixa foi batido na última carga: subir. */
      kind: "raise";
      kg: number;
      reps: number;
      /** O aumento sugerido, já em kg e arredondado para 0,5. */
      from: number;
      to: number;
      isToday: boolean;
    }
  | {
      /** Vários treinos sem passar do melhor: antes de mexer no treino, conferir sono, comida e adesão. */
      kind: "stalled";
      sessions: number;
      isToday: boolean;
    }
  | {
      /** Manter a carga e buscar uma repetição a mais. */
      kind: "hold";
      kg: number;
      reps: number;
      target: number;
      isToday: boolean;
    };

/** Um recorde: o treino em que a força estimada (1RM) passou a de todos os anteriores do exercício. */
export interface RecordEntry {
  id: string;
  name: string;
  date: string;
  kg: number;
  reps: number;
  /** O 1RM estimado desse treino, e quanto passou do melhor de antes. */
  oneRepMax: number;
  gain: number;
}

/** As séries de um músculo na semana: as previstas pelo plano e as dos exercícios já registrados. */
export interface MuscleVolume {
  muscle: Muscle;
  label: string;
  planned: number;
  done: number;
}

/** O peso que se acompanha para ganhar massa: a média da última semana e o ritmo, em kg por semana. */
export interface WeightTrend {
  /** Média das medições dos 7 dias até `asOf`. */
  average: number;
  asOf: string;
  /** Ritmo dos últimos 28 dias; `null` com poucas medições ou muito juntas. */
  perWeek: number | null;
  /** A faixa de ganho por semana, em kg, para o peso de agora. */
  band: { min: number; max: number };
  status: "low" | "in" | "high" | null;
}

/** A medida mais recente e quanto mudou na janela de dias, com a data da medida de onde se parte (`null` sem outra medida). */
export interface MeasureChange {
  last: SeriesPoint;
  change: number | null;
  since: string | null;
}

/** Um dia de treino no registro: o que foi feito, na ordem do plano. */
export interface HistoryDay {
  date: string;
  /** A sessão do primeiro exercício do dia. */
  session: string;
  lines: { id: string; name: string; entry: WorkoutLogEntry }[];
}
