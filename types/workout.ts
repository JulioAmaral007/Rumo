import type { z } from "zod";

import type { Muscle, PlanExercise, SessionId } from "@/lib/workout/plan";
import type { MEASURE_KEYS, workoutPlanSchema, workoutSchema } from "@/schemas/workout.schema";

export type Workout = z.infer<typeof workoutSchema>;

/** O que se fez num exercício num dia: as séries e a anotação. */
export type WorkoutLogEntry = Workout["logs"][string][string];

/** Uma série: a carga e as repetições. */
export type WorkoutSet = WorkoutLogEntry["sets"][number];

/** Os registros de um exercício, por data "YYYY-MM-DD". */
export type ExerciseLog = Workout["logs"][string];

/** A semana e as fichas de quem treina. */
export type WorkoutPlan = z.infer<typeof workoutPlanSchema>;

/** Um exercício como aparece numa ficha: o conteúdo do plano (ou o padrão, num criado pela pessoa) com as séries dela. */
export interface SheetExercise extends Omit<PlanExercise, "key" | "warmup"> {
  /** O id sob o qual os registros ficam, como "pu-supinoinc". */
  id: string;
  /** O aquecimento: rampa (50% e 80% da carga), só os 80% ou nenhum. */
  warmup: "ramp" | "single" | "none";
}

export type MeasureKey = (typeof MEASURE_KEYS)[number];

/** As medidas de um dia. */
export type DayMeasures = Workout["measures"][string];

/** Um ponto de uma série no tempo. */
export interface SeriesPoint {
  date: string;
  value: number;
}

/** A carga de um treino num exercício: a maior do dia e as repetições de cada série. */
export interface LoadPoint {
  date: string;
  kg: number;
  reps: number[];
}

/** O que fazer no próximo treino de um exercício, pelo que veio antes. */
export type ProgressAdvice =
  /** Todas as séries no topo da faixa: subir um passo. */
  | { kind: "raise"; kg: number; last: LoadPoint }
  /** Vários treinos sem passar do melhor: antes de mexer no treino, conferir sono, comida e adesão. */
  | { kind: "stalled"; sessions: number; last: LoadPoint }
  /** Manter a carga e buscar repetições. */
  | { kind: "hold"; kg: number; last: LoadPoint };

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

/** A tabela de medidas: as últimas medições antes de hoje, a de hoje e a mudança desde a primeira mostrada. */
export interface MeasureTable {
  /** As datas das colunas anteriores a hoje, da mais antiga para a mais nova. */
  dates: string[];
  rows: Record<MeasureKey, { past: (number | null)[]; today: number | null; change: number | null }>;
}

/** As séries previstas de um músculo na semana. */
export interface MuscleVolume {
  muscle: Muscle;
  label: string;
  sets: number;
}

/** Um dia da semana na tela: a ficha que cai nele e se já foi treinado. */
export interface WeekDay {
  date: string;
  session: SessionId | null;
  trained: boolean;
}

/** Um dia de treino no registro: o que foi feito, na ordem da ficha. */
export interface HistoryDay {
  date: string;
  /** O nome da ficha do dia. */
  session: string;
  sets: number;
  /** As anotações do dia, juntas. */
  note: string;
  lines: { id: string; name: string; entry: WorkoutLogEntry }[];
}
