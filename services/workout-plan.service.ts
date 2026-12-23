/** A semana e as fichas: o que cai em cada dia e os exercícios de cada ficha. Puro; quem grava é o repositório. */
import { weekdayOfDate } from "@/lib/month";
import {
  DEFAULT_WEEK,
  EXERCISE_INDEX,
  SESSIONS,
  SESSION_IDS,
  exerciseIdOf,
  getSession,
  type PlanExercise,
  type SessionId,
} from "@/lib/workout/plan";
import { MAX_EXERCISE_NAME, MAX_SHEET_EXERCISES, MAX_SHEET_SETS } from "@/schemas/workout.schema";
import type { SheetExercise, WeekDay, Workout, WorkoutPlan } from "@/types/workout";

/** As séries de um exercício que a pessoa acabou de pôr numa ficha. */
const NEW_EXERCISE_SETS = 3;

/** O que um exercício criado pela pessoa assume, já que ela só dá o nome. */
const CUSTOM_EXERCISE = {
  reps: "8–12",
  rir: "RIR 1–2",
  muscles: {},
  warmup: "single",
  step: 2.5,
  restSeconds: 90,
  restLabel: "90 s",
} as const;

/** O plano do app: o ponto de partida de quem nunca mexeu nas fichas. */
export const DEFAULT_PLAN: WorkoutPlan = {
  week: [...DEFAULT_WEEK],
  sheets: Object.fromEntries(
    SESSIONS.map((session) => [
      session.id,
      session.exercises.map((exercise) => ({ id: exerciseIdOf(session.id, exercise.key), sets: exercise.sets })),
    ])
  ) as WorkoutPlan["sheets"],
  custom: {},
};

export function getPlan(workout: Workout): WorkoutPlan {
  return workout.plan ?? DEFAULT_PLAN;
}

/** O exercício do app com esse id: o da própria ficha quando há (o aquecimento muda de uma para a outra). */
function findBuiltIn(session: SessionId, id: string): PlanExercise | null {
  const own = getSession(session).exercises.find((exercise) => exerciseIdOf(session, exercise.key) === id);
  return own ?? EXERCISE_INDEX.get(id)?.exercise ?? null;
}

export function getExerciseName(plan: WorkoutPlan, id: string): string | null {
  return EXERCISE_INDEX.get(id)?.name ?? plan.custom[id] ?? null;
}

function toWarmup({ warmup }: PlanExercise): SheetExercise["warmup"] {
  if (warmup.none) return "none";
  return warmup.text.startsWith("2") ? "ramp" : "single";
}

/** Os exercícios de uma ficha, na ordem dela. Um id que o app já não conhece fica de fora. */
export function getSheet(plan: WorkoutPlan, session: SessionId): SheetExercise[] {
  return plan.sheets[session].flatMap<SheetExercise>(({ id, sets }) => {
    const builtIn = findBuiltIn(session, id);
    if (builtIn) {
      const { key: _key, warmup: _warmup, ...content } = builtIn;
      return [{ ...content, id, sets, warmup: toWarmup(builtIn) }];
    }
    const name = plan.custom[id];
    return name ? [{ ...CUSTOM_EXERCISE, id, name, sets }] : [];
  });
}

export function getSheetSets(sheet: readonly SheetExercise[]): number {
  return sheet.reduce((sum, exercise) => sum + exercise.sets, 0);
}

/** Segunda é 0, domingo é 6: a posição do dia na semana das fichas. */
export function weekIndexOf(date: string): number {
  return (weekdayOfDate(date) + 6) % 7;
}

/** A ficha que abre: a do dia; num descanso, a do próximo dia com treino. */
export function getOpeningSession(plan: WorkoutPlan, today: string): SessionId {
  const start = weekIndexOf(today);
  for (let ahead = 0; ahead < 7; ahead++) {
    const session = plan.week[(start + ahead) % 7];
    if (session) return session;
  }
  return SESSION_IDS[0];
}

/** Os sete dias da semana (`weekDates`, de segunda a domingo) com a ficha de cada um. */
export function getWeek(plan: WorkoutPlan, weekDates: readonly string[], trained: ReadonlySet<string>): WeekDay[] {
  return weekDates.map((date, index) => ({ date, session: plan.week[index] ?? null, trained: trained.has(date) }));
}

/** Quantos dias da semana a ficha cai. */
export function countWeekDays(plan: WorkoutPlan, session: SessionId): number {
  return plan.week.filter((item) => item === session).length;
}

/** A ficha de um dia do registro: a que tem mais dos exercícios feitos nele. */
export function findDaySession(plan: WorkoutPlan, ids: readonly string[]): SessionId | null {
  let best: SessionId | null = null;
  let bestCount = 0;
  for (const session of SESSION_IDS) {
    const sheet = new Set(getSheet(plan, session).map((exercise) => exercise.id));
    const count = ids.filter((id) => sheet.has(id)).length;
    if (count > bestCount) {
      best = session;
      bestCount = count;
    }
  }
  return best;
}

export function setDaySession(plan: WorkoutPlan, dayIndex: number, session: SessionId | null): WorkoutPlan {
  return { ...plan, week: plan.week.map((item, index) => (index === dayIndex ? session : item)) };
}

function withSheet(plan: WorkoutPlan, session: SessionId, sheet: WorkoutPlan["sheets"][SessionId]): WorkoutPlan {
  return { ...plan, sheets: { ...plan.sheets, [session]: sheet } };
}

export function changeSets(plan: WorkoutPlan, session: SessionId, id: string, delta: number): WorkoutPlan {
  return withSheet(
    plan,
    session,
    plan.sheets[session].map((item) =>
      item.id === id ? { ...item, sets: Math.min(MAX_SHEET_SETS, Math.max(1, item.sets + delta)) } : item
    )
  );
}

/** Tira o exercício da ficha; o registro dele continua guardado. A ficha não fica vazia. */
export function removeExercise(plan: WorkoutPlan, session: SessionId, id: string): WorkoutPlan {
  if (plan.sheets[session].length <= 1) return plan;
  return withSheet(
    plan,
    session,
    plan.sheets[session].filter((item) => item.id !== id)
  );
}

function normalizeName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .trim()
    .toLowerCase();
}

/** O id de um exercício que já se conhece por esse nome (do app, ou criado antes): o registro dele volta junto. */
function findIdByName(plan: WorkoutPlan, name: string): string | null {
  const wanted = normalizeName(name);
  for (const [id, exercise] of EXERCISE_INDEX) if (normalizeName(exercise.name) === wanted) return id;
  return Object.keys(plan.custom).find((id) => normalizeName(plan.custom[id]) === wanted) ?? null;
}

/** Põe um exercício no fim da ficha, pelo nome. `newId` é o que ele recebe se o nome for novo. */
export function addExercise(
  plan: WorkoutPlan,
  session: SessionId,
  name: string,
  newId: string
): { plan: WorkoutPlan } | { error: string } {
  const trimmed = name.trim().slice(0, MAX_EXERCISE_NAME);
  if (!trimmed) return { error: "Digite o nome do exercício." };
  if (plan.sheets[session].length >= MAX_SHEET_EXERCISES) return { error: "A ficha já está cheia." };

  const known = findIdByName(plan, trimmed);
  const id = known ?? newId;
  if (plan.sheets[session].some((item) => item.id === id)) return { error: "Esse exercício já está na ficha." };

  const sets = findBuiltIn(session, id)?.sets ?? NEW_EXERCISE_SETS;
  const next = withSheet(plan, session, [...plan.sheets[session], { id, sets }]);
  return { plan: known ? next : { ...next, custom: { ...next.custom, [id]: trimmed } } };
}
