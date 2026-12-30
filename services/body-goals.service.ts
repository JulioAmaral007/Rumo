/**
 * As metas do corpo para uma altura e um punho: calculadas, nunca guardadas. Só a cintura e o peso têm base de saúde; as outras são
 * proporções clássicas do fisiculturismo natural, uma referência estética.
 *
 * Fontes (pesquisa de 2026-12-30): NICE NG246 (cintura abaixo de metade da altura; IMC de 18,5 a 24,9) e a fórmula de
 * John McCallum (1965), em que o peito sai do punho e as outras medidas são uma fração do peito. A cintura fica de fora
 * dela: a da altura é a que tem relação com a saúde.
 */
import type { MeasureKey } from "@/types/workout";

/** 45% da altura: o começo da faixa que os guias de proporção citam (45% a 47%), com folga do limite de saúde, 50%. */
const WAIST_TO_HEIGHT = 0.45;
/** Ombros ÷ cintura: a proporção áurea, sobre a cintura que a fórmula dá para esse peito, para seguir a mesma estrutura. */
const SHOULDER_TO_WAIST = 1.618;
/** McCallum: o peito é tantas vezes o punho, e cada medida é uma fração do peito. */
const CHEST_TO_WRIST = 6.5;
const OF_CHEST = { waist: 0.7, hips: 0.85, thigh: 0.53, arm: 0.36, calf: 0.34 } as const;
/** O topo da faixa saudável de IMC: para quem treina, o peso a mais é para ser músculo. */
const TARGET_BMI = 24.9;

/** `atLeast`: crescer até lá; `atMost`: não passar; `around`: chegar perto, por cima ou por baixo. */
type GoalKind = "atLeast" | "atMost" | "around";

const GOAL_KIND: Readonly<Record<MeasureKey, GoalKind>> = {
  weight: "around",
  hips: "around",
  waist: "atMost",
  shoulders: "atLeast",
  chest: "atLeast",
  arm: "atLeast",
  thigh: "atLeast",
  calf: "atLeast",
};

/** A folga de quem está "perto": o peso oscila isso de um dia para o outro. */
const AROUND_TOLERANCE = 1;

export type BodyGoals = Readonly<Record<MeasureKey, number>>;

/** As metas em números inteiros: uma casa decimal prometeria uma precisão que elas não têm. */
export function getBodyGoals(heightCm: number, wristCm: number): BodyGoals {
  const chest = wristCm * CHEST_TO_WRIST;
  return {
    weight: Math.round(TARGET_BMI * (heightCm / 100) ** 2),
    waist: Math.round(heightCm * WAIST_TO_HEIGHT),
    shoulders: Math.round(chest * OF_CHEST.waist * SHOULDER_TO_WAIST),
    chest: Math.round(chest),
    hips: Math.round(chest * OF_CHEST.hips),
    thigh: Math.round(chest * OF_CHEST.thigh),
    arm: Math.round(chest * OF_CHEST.arm),
    calf: Math.round(chest * OF_CHEST.calf),
  };
}

/** Quanto falta ganhar (positivo) ou perder (negativo) até a meta; 0 é meta batida. */
export function getGoalGap(key: MeasureKey, goal: number, value: number): number {
  const gap = Math.round((goal - value) * 10) / 10;
  switch (GOAL_KIND[key]) {
    case "atLeast":
      return Math.max(0, gap);
    case "atMost":
      return gap < 0 ? gap : 0;
    case "around":
      return Math.abs(gap) <= AROUND_TOLERANCE ? 0 : gap;
  }
}
