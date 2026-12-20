/**
 * Força: o 1RM estimado de cada treino, o conselho de carga do próximo e os recordes. Puro, sem gravar nada. Como o
 * app guarda uma carga e uma repetição por exercício por dia (a série de trabalho), tudo aqui parte desse par.
 */
import { addDaysToDate } from "@/lib/month";
import { roundToHalf } from "@/lib/utils";
import { EXERCISE_INDEX } from "@/lib/workout/plan";
import type { ExerciseLog, ProgressAdvice, RecordEntry, SeriesPoint, Workout } from "@/types/workout";

import { topOfRange } from "./workout.service";

/** Quantos treinos seguidos sem bater o melhor até ali contam como estagnação (o guia manda checar sono e dieta). */
export const STALL_SESSIONS = 3;

interface Session {
  date: string;
  kg: number;
  reps: number;
  oneRepMax: number;
}

function roundTenth(value: number): number {
  return Math.round(value * 10) / 10;
}

/**
 * Epley: kg × (1 + reps ÷ 30). É uma estimativa, boa para comparar um treino com o outro no mesmo exercício; não
 * serve para dizer quanto se levantaria numa repetição só.
 */
export function estimateOneRepMax(kg: number, reps: number): number {
  return reps <= 1 ? kg : kg * (1 + reps / 30);
}

/** Os treinos com carga e repetições até `date`, do mais antigo ao mais novo. */
function getSessions(log: ExerciseLog, date: string): Session[] {
  return Object.keys(log)
    .sort()
    .filter((day) => day <= date)
    .flatMap((day) => {
      const { kg, reps } = log[day];
      return kg && kg > 0 && reps && reps > 0
        ? [{ date: day, kg, reps, oneRepMax: roundTenth(estimateOneRepMax(kg, reps)) }]
        : [];
    });
}

/**
 * A força de cada dia (1RM estimado), do mais antigo ao mais novo: sobe quando sobe a carga ou quando sobem as
 * repetições. Sem repetições em nenhum dia, cai para a carga pura.
 */
export function getStrengthSeries(log: ExerciseLog): SeriesPoint[] {
  const sessions = getSessions(log, "9999-12-31");
  if (sessions.length > 0) {
    return sessions.map(({ date, oneRepMax }) => ({ date, value: oneRepMax, reps: null }));
  }
  return Object.keys(log)
    .sort()
    .flatMap((date) => {
      const { kg } = log[date];
      return kg && kg > 0 ? [{ date, value: kg, reps: null }] : [];
    });
}

/** Quantos dos últimos treinos, em fila, não passaram do melhor que veio antes. */
function countStalledSessions(sessions: readonly Session[]): number {
  let best = sessions[0]?.oneRepMax ?? 0;
  let run = 0;
  for (const session of sessions.slice(1)) {
    if (session.oneRepMax > best) {
      best = session.oneRepMax;
      run = 0;
    } else {
      run += 1;
    }
  }
  return run;
}

/**
 * O que fazer no próximo treino do exercício, pelo último registro até `date`:
 * - topo da faixa batido → subir a carga (2,5–5% no tronco, 5–10% nas pernas); só vale se foi em todas as séries,
 *   e quem sabe é a pessoa;
 * - {@link STALL_SESSIONS} treinos sem passar do melhor → conferir sono, comida e adesão antes de mexer;
 * - senão → manter a carga e buscar uma repetição a mais.
 */
export function getProgressAdvice(
  log: ExerciseLog,
  topReps: number,
  lowerBody: boolean,
  date: string
): ProgressAdvice | null {
  if (topReps === 0) return null;
  const sessions = getSessions(log, date);
  const last = sessions.at(-1);
  if (!last) return null;
  const isToday = last.date === date;

  if (last.reps >= topReps) {
    return {
      kind: "raise",
      kg: last.kg,
      reps: last.reps,
      from: roundToHalf(last.kg * (lowerBody ? 1.05 : 1.025)),
      to: roundToHalf(last.kg * (lowerBody ? 1.1 : 1.05)),
      isToday,
    };
  }

  const stalled = countStalledSessions(sessions);
  if (stalled >= STALL_SESSIONS) return { kind: "stalled", sessions: stalled, isToday };
  return { kind: "hold", kg: last.kg, reps: last.reps, target: last.reps + 1, isToday };
}

/** O conselho de carga do plano inteiro, de uma vez: quem pode subir a carga e quem está parado. */
export interface ProgressSummary {
  /** Bateram o topo da faixa no último treino, na ordem do plano. */
  raise: string[];
  /** {@link STALL_SESSIONS} treinos ou mais sem passar do melhor, na ordem do plano. */
  stalled: string[];
}

/**
 * Junta o conselho de cada exercício com registro (o mesmo da linha embaixo dele, {@link getProgressAdvice}), para ver
 * sem abrir sessão por sessão. Um exercício que aparece em duas sessões conta uma vez.
 */
export function getProgressSummary(logs: Workout["logs"], today: string): ProgressSummary {
  const raise: string[] = [];
  const stalled: string[] = [];

  for (const [id, { name, session, exercise }] of EXERCISE_INDEX) {
    const log = logs[id];
    if (!log) continue;
    const advice = getProgressAdvice(log, topOfRange(exercise.reps), session.lowerBody, today);
    if (advice?.kind === "raise") raise.push(name);
    else if (advice?.kind === "stalled") stalled.push(name);
  }

  return { raise, stalled };
}

/**
 * O último recorde de cada exercício nos últimos `days` dias: o treino em que o 1RM estimado passou o melhor de
 * todos os anteriores. O primeiro treino de um exercício não é recorde (não há contra o que comparar). Do mais
 * novo ao mais antigo.
 */
export function getRecentRecords(logs: Workout["logs"], today: string, days: number): RecordEntry[] {
  const since = addDaysToDate(today, -days);
  const records: RecordEntry[] = [];

  for (const [id, log] of Object.entries(logs)) {
    const planned = EXERCISE_INDEX.get(id);
    if (!planned) continue;

    const sessions = getSessions(log, today);
    let best = sessions[0]?.oneRepMax ?? 0;
    let latest: RecordEntry | null = null;
    for (const session of sessions.slice(1)) {
      if (session.oneRepMax <= best) continue;
      latest = {
        id,
        name: planned.name,
        date: session.date,
        kg: session.kg,
        reps: session.reps,
        oneRepMax: session.oneRepMax,
        gain: roundTenth(session.oneRepMax - best),
      };
      best = session.oneRepMax;
    }
    if (latest && latest.date >= since) records.push(latest);
  }

  return records.sort((a, b) => (a.date === b.date ? b.gain - a.gain : a.date < b.date ? 1 : -1));
}
