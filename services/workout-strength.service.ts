/** Força: a carga de cada treino, o conselho para o próximo e o aquecimento. Puro, sem gravar nada. */
import { formatDecimal } from "@/lib/decimal";
import type { ExerciseLog, LoadPoint, ProgressAdvice, SheetExercise, WorkoutSet } from "@/types/workout";

import { topOfRange } from "./workout.service";

/** Quantos treinos seguidos sem bater o melhor até ali contam como estagnação (o guia manda checar sono e dieta). */
export const STALL_SESSIONS = 3;

interface Session extends LoadPoint {
  /** Para comparar um treino com o outro: o 1RM estimado ou, sem carga, o máximo de repetições. */
  score: number;
}

/**
 * Epley: kg × (1 + reps ÷ 30). É uma estimativa, boa para comparar um treino com o outro no mesmo exercício; não
 * serve para dizer quanto se levantaria numa repetição só.
 */
export function estimateOneRepMax(kg: number, reps: number): number {
  return reps <= 1 ? kg : kg * (1 + reps / 30);
}

function toSession(date: string, sets: readonly WorkoutSet[]): Session | null {
  const kg = Math.max(0, ...sets.map((set) => set.kg ?? 0));
  const reps = sets.flatMap((set) => (set.reps ? [set.reps] : []));
  if (kg === 0 && reps.length === 0) return null;
  const score =
    kg > 0 ? Math.max(kg, ...sets.map((set) => estimateOneRepMax(set.kg ?? 0, set.reps ?? 0))) : Math.max(...reps);
  return { date, kg, reps, score: Math.round(score * 10) / 10 };
}

function getSessions(log: ExerciseLog, keep: (date: string) => boolean): Session[] {
  return Object.keys(log)
    .filter(keep)
    .sort()
    .flatMap((date) => toSession(date, log[date].sets) ?? []);
}

/** A carga de cada treino até `until`, do mais antigo ao mais novo. */
export function getLoadPoints(log: ExerciseLog, until: string): LoadPoint[] {
  return getSessions(log, (date) => date <= until).map(({ date, kg, reps }) => ({ date, kg, reps }));
}

/** Quantos dos últimos treinos, em fila, não passaram do melhor que veio antes. */
function countStalledSessions(sessions: readonly Session[]): number {
  let best = sessions[0]?.score ?? 0;
  let run = 0;
  for (const session of sessions.slice(1)) {
    if (session.score > best) {
      best = session.score;
      run = 0;
    } else {
      run += 1;
    }
  }
  return run;
}

type Target = Pick<SheetExercise, "reps" | "sets" | "step">;

/**
 * Quantas repetições ainda faltam para todas as séries chegarem ao topo da faixa; 0 é "já dá para subir". Um registro
 * de uma série só (os de antes das séries) vale pela série de trabalho.
 */
export function getRepsToRaise(reps: readonly number[], { reps: range, sets }: Target): number {
  const top = topOfRange(range);
  if (reps.length === 1 && reps[0] >= top) return 0;
  const done = reps.slice(0, sets).reduce((sum, value) => sum + Math.min(value, top), 0);
  return Math.max(0, sets * top - done);
}

/**
 * Quanto do caminho até subir a carga o treino andou, de 0 a 1 (todas as séries no topo da faixa). Um registro de uma
 * série só vale pela série de trabalho, menos no dia ainda aberto (`isOpen`), em que as outras séries estão por fazer.
 */
export function getGoalShare(reps: readonly number[], { reps: range, sets }: Target, isOpen = false): number {
  const top = topOfRange(range);
  if (top === 0 || reps.length === 0) return 0;
  const counted = reps.length === 1 && !isOpen ? 1 : sets;
  const done = reps.slice(0, counted).reduce((sum, value) => sum + Math.min(value, top), 0);
  return done / (counted * top);
}

/**
 * O que fazer no treino de `date`, pelo que veio antes dele:
 * - todas as séries no topo da faixa → subir um passo de carga;
 * - {@link STALL_SESSIONS} treinos sem passar do melhor → conferir sono, comida e adesão antes de mexer;
 * - senão → manter a carga e buscar mais repetições.
 */
export function getProgressAdvice(log: ExerciseLog, target: Target, date: string): ProgressAdvice | null {
  const sessions = getSessions(log, (day) => day < date);
  const session = sessions.at(-1);
  if (!session) return null;
  const last: LoadPoint = { date: session.date, kg: session.kg, reps: session.reps };

  if (last.reps.length > 0 && getRepsToRaise(last.reps, target) === 0) {
    return { kind: "raise", kg: last.kg + target.step, last };
  }
  const stalled = countStalledSessions(sessions);
  if (stalled >= STALL_SESSIONS) return { kind: "stalled", sessions: stalled, last };
  return { kind: "hold", kg: last.kg, last };
}

/** A carga do aquecimento, num valor que dá para montar: múltiplo do passo, nunca menos que um passo. */
function roundToStep(value: number, step: number): string {
  return formatDecimal(Math.max(step, Math.round(value / step) * step), 2);
}

/** A frase do aquecimento de um exercício, com as cargas quando já se sabe a de trabalho. */
export function describeWarmup({ warmup, step }: Pick<SheetExercise, "warmup" | "step">, workKg: number | null): string {
  if (warmup === "none") return "Sem série de aquecimento neste.";
  if (!workKg) {
    return warmup === "ramp"
      ? "Aqueça com metade da carga e depois com 80%."
      : "Aqueça com 80% da carga, 3 a 4 vezes.";
  }
  const heavy = `${roundToStep(workKg * 0.8, step)} kg × 4`;
  return warmup === "ramp" ? `Aqueça com ${roundToStep(workKg * 0.5, step)} kg × 8 e ${heavy}.` : `Aqueça com ${heavy}.`;
}
