/**
 * Volume e constância: quantas séries cada músculo recebe na semana e se os treinos estão sendo feitos. Puro.
 * O app guarda uma carga e uma repetição por exercício por dia, não cada série; então "feito" é o que o plano
 * prevê para os exercícios que já têm registro.
 */
import { addDaysToDate } from "@/lib/month";
import { EXERCISE_INDEX, MUSCLES, MUSCLE_LABELS, SESSIONS, WEEK_PLAN, type Muscle } from "@/lib/workout/plan";
import type { MuscleVolume, Workout } from "@/types/workout";

/**
 * A faixa de séries por músculo por semana que as revisões de hipertrofia mais apontam (10 a 20). É referência,
 * não meta guardada: mais que isso rende cada vez menos.
 */
export const SETS_RANGE = { min: 10, max: 20 } as const;

/** Um treino só conta como feito com pelo menos tantos exercícios registrados no dia (meia sessão). */
export const MIN_EXERCISES_PER_SESSION = 3;

/** A janela da constância: quatro semanas, com cinco treinos planejados em cada. */
export const CONSISTENCY_DAYS = 28;

function emptyTotals(): Record<Muscle, number> {
  return Object.fromEntries(MUSCLES.map((muscle) => [muscle, 0])) as Record<Muscle, number>;
}

/** As séries da semana pelo plano: cada sessão entra tantas vezes quantos dias da semana ela cai (perna, duas). */
const PLANNED_SETS: Readonly<Record<Muscle, number>> = (() => {
  const totals = emptyTotals();
  for (const { session: sessionId } of WEEK_PLAN) {
    const session = SESSIONS.find((item) => item.id === sessionId);
    for (const { sets, muscles } of session?.exercises ?? []) {
      for (const muscle of MUSCLES) totals[muscle] += sets * (muscles[muscle] ?? 0);
    }
  }
  return totals;
})();

/** Os músculos com as séries previstas na semana e as dos exercícios registrados nos dias de `weekDates`. */
export function getWeeklyMuscleVolume(workout: Workout, weekDates: readonly string[]): MuscleVolume[] {
  const done = emptyTotals();
  for (const [id, log] of Object.entries(workout.logs)) {
    const planned = EXERCISE_INDEX.get(id);
    if (!planned) continue;
    const days = weekDates.filter((date) => log[date] !== undefined).length;
    if (days === 0) continue;
    for (const muscle of MUSCLES) done[muscle] += days * planned.exercise.sets * (planned.exercise.muscles[muscle] ?? 0);
  }

  return MUSCLES.map((muscle) => ({
    muscle,
    label: MUSCLE_LABELS[muscle],
    planned: PLANNED_SETS[muscle],
    done: done[muscle],
  }));
}

/** Quantos treinos foram feitos nos últimos {@link CONSISTENCY_DAYS} dias, e quantos o plano previa nesse tempo. */
export function getConsistency(workout: Workout, today: string): { trained: number; planned: number } {
  const since = addDaysToDate(today, -(CONSISTENCY_DAYS - 1));
  const exercisesByDate = new Map<string, number>();
  for (const [id, log] of Object.entries(workout.logs)) {
    if (!EXERCISE_INDEX.has(id)) continue;
    for (const date of Object.keys(log)) {
      if (date < since || date > today) continue;
      exercisesByDate.set(date, (exercisesByDate.get(date) ?? 0) + 1);
    }
  }

  const planned = WEEK_PLAN.length * (CONSISTENCY_DAYS / 7);
  const trained = [...exercisesByDate.values()].filter((count) => count >= MIN_EXERCISES_PER_SESSION).length;
  // Treino no fim de semana é extra: não passa do que o plano pedia.
  return { trained: Math.min(trained, planned), planned };
}
