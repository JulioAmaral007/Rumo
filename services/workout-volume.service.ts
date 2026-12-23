/** Volume: quantas séries cada músculo recebe numa semana, pelas fichas de cada dia. Puro. */
import { MUSCLES, MUSCLE_LABELS } from "@/lib/workout/plan";
import type { MuscleVolume, WorkoutPlan } from "@/types/workout";

import { getSheet } from "./workout-plan.service";

/**
 * A faixa de séries por músculo por semana que as revisões de hipertrofia mais apontam (10 a 20). É referência,
 * não meta guardada: mais que isso rende cada vez menos.
 */
export const SETS_RANGE = { min: 10, max: 20 } as const;

/**
 * As séries de cada músculo na semana, do que mais treina ao que menos treina: cada ficha conta tantas vezes quantos
 * dias ela cai, e o músculo que só ajuda conta meia série. Um exercício criado pela pessoa não entra (o app não sabe
 * que músculo ele trabalha).
 */
export function getWeeklyMuscleSets(plan: WorkoutPlan): MuscleVolume[] {
  const sheets = plan.week.flatMap((session) => (session ? getSheet(plan, session) : []));
  return MUSCLES.map((muscle) => ({
    muscle,
    label: MUSCLE_LABELS[muscle],
    sets: sheets.reduce((sum, { sets, muscles }) => sum + sets * (muscles[muscle] ?? 0), 0),
  })).sort((a, b) => b.sets - a.sets);
}
