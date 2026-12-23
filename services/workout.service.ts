/** Treino: o registro das séries, a semana e as medidas. As contas daqui são puras; as gravações vão pelo repositório. */
import { formatDecimal, parseDecimal } from "@/lib/decimal";
import { addDaysToDate, dayMonthLabel, isDateValue, weekdayOfDate } from "@/lib/month";
import { EXERCISE_INDEX, getSession, storedExerciseId } from "@/lib/workout/plan";
import { isPostureLogId } from "@/lib/workout/posture";
import * as workoutRepository from "@/repositories/workout.repository";
import { legacyBackupSchema, type LogEntryInput, type MeasuresInput } from "@/schemas/workout.schema";
import type {
  DayMeasures,
  ExerciseLog,
  HistoryDay,
  MeasureKey,
  Workout,
  WorkoutLogEntry,
  WorkoutPlan,
  WorkoutSet,
} from "@/types/workout";

import { findDaySession, getExerciseName, getPlan, getSheet } from "./workout-plan.service";

/** Sempre o mesmo objeto para um exercício sem registro: quem recebe por props não redesenha à toa. */
const NO_LOG: ExerciseLog = {};

export function getExerciseLog(workout: Workout, exerciseId: string): ExerciseLog {
  return workout.logs[exerciseId] ?? NO_LOG;
}

/** O topo da faixa de repetições: "8–12" → 12. */
export function topOfRange(reps: string): number {
  const numbers = reps.match(/\d+/g);
  return numbers ? Number(numbers[numbers.length - 1]) : 0;
}

/** O começo da faixa de repetições: "8–12" → 8. */
export function bottomOfRange(reps: string): number {
  return Number(reps.match(/\d+/)?.[0] ?? 0);
}

/** "27,5 kg"; sem carga (o peso do próprio corpo), "peso do corpo". */
export function describeKg(kg: number | null): string {
  return kg ? `${formatDecimal(kg, 2)} kg` : "peso do corpo";
}

/** "30 kg × 8": uma série, para uma linha. */
export function describeSet({ kg, reps }: WorkoutSet): string {
  if (reps === null) return describeKg(kg);
  return kg ? `${describeKg(kg)} × ${reps}` : `${reps} rep.`;
}

/** As séries de um dia numa linha: "27,5 kg × 10, 10, 9" quando a carga é a mesma; senão, série a série. */
export function describeSets(sets: readonly WorkoutSet[]): string {
  if (sets.length === 0) return "só anotação";
  const [first] = sets;
  const sameLoad = sets.every((set) => (set.kg ?? 0) === (first.kg ?? 0) && set.reps !== null);
  if (!sameLoad) return sets.map(describeSet).join(" · ");
  const reps = sets.map((set) => set.reps).join(", ");
  return first.kg ? `${describeKg(first.kg)} × ${reps}` : `${reps} rep.`;
}

/** Os sete dias da semana de `today`, de segunda a domingo. */
export function getWeekDates(today: string): string[] {
  const sinceMonday = (weekdayOfDate(today) + 6) % 7;
  const monday = addDaysToDate(today, -sinceMonday);
  return Array.from({ length: 7 }, (_, index) => addDaysToDate(monday, index));
}

/** Os dias com ao menos uma série. Só anotar, ou marcar só a postura, não é ter treinado. */
export function getTrainedDates(workout: Workout): ReadonlySet<string> {
  const dates = new Set<string>();
  for (const [id, log] of Object.entries(workout.logs)) {
    if (isPostureLogId(id)) continue;
    for (const [date, entry] of Object.entries(log)) if (entry.sets.length > 0) dates.add(date);
  }
  return dates;
}

/** Os dias de treino, do mais novo ao mais antigo, com o que foi feito em cada um. `month` limita a um mês. */
export function getHistory(workout: Workout, limit: number, month?: string): HistoryDay[] {
  const plan = getPlan(workout);
  const byDate = new Map<string, HistoryDay["lines"]>();
  for (const [id, log] of Object.entries(workout.logs)) {
    const name = getExerciseName(plan, id);
    // A postura e um exercício que o app já não conhece não têm linha aqui.
    if (!name) continue;
    for (const [date, entry] of Object.entries(log)) {
      if (month && !date.startsWith(month)) continue;
      const lines = byDate.get(date) ?? [];
      lines.push({ id, name, entry });
      byDate.set(date, lines);
    }
  }

  return [...byDate.keys()]
    .sort()
    .reverse()
    .slice(0, limit)
    .map((date) => {
      const lines = byDate.get(date) ?? [];
      const session = findDaySession(plan, lines.map((line) => line.id));
      const order = new Map(session ? getSheet(plan, session).map((item, index) => [item.id, index]) : []);
      lines.sort((a, b) => (order.get(a.id) ?? order.size) - (order.get(b.id) ?? order.size));
      return {
        date,
        session: session ? getSession(session).tab : "Treino",
        sets: lines.reduce((sum, line) => sum + line.entry.sets.length, 0),
        note: lines.flatMap((line) => line.entry.note ?? []).join(" "),
        lines,
      };
    });
}

/** Todo o registro em texto, do dia mais antigo ao mais novo, para colar onde a pessoa quiser. */
export function historyAsText(workout: Workout): string {
  const days = getHistory(workout, Number.POSITIVE_INFINITY).reverse();
  if (days.length === 0) return "Nenhum registro.";
  return days
    .map(({ date, session, lines }) => {
      const rows = lines.map(({ name, entry }) => {
        const note = entry.note ? ` (${entry.note})` : "";
        return `  ${name} — ${describeSets(entry.sets)}${note}`;
      });
      return [`${dayMonthLabel(date)} · ${session}`, ...rows].join("\n");
    })
    .join("\n\n");
}

export async function saveEntry({ exercise, date, sets, note }: LogEntryInput): Promise<void> {
  // Sem série nem anotação, não há o que guardar: o registro do dia some.
  const entry = sets.length === 0 && note === null ? null : { sets, note };
  await workoutRepository.saveLogEntry(exercise, date, entry);
}

export async function savePlan(plan: WorkoutPlan): Promise<void> {
  await workoutRepository.savePlan(plan);
}

export async function saveMeasures({ date, values }: MeasuresInput): Promise<void> {
  await workoutRepository.saveDayMeasures(date, Object.keys(values).length > 0 ? values : null);
}

/* ---------- histórico do antigo app Treino ---------- */

/** As chaves do app Treino (em português) e as daqui. */
const LEGACY_MEASURE_KEYS: Record<string, MeasureKey> = {
  peso: "weight",
  cintura: "waist",
  quadril: "hips",
  peito: "chest",
  ombros: "shoulders",
  braco: "arm",
  coxa: "thigh",
  panturrilha: "calf",
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Texto digitado no app Treino (ou número) → número válido, ou `null`. */
function legacyNumber(value: unknown, max: number, integer: boolean): number | null {
  const parsed = typeof value === "number" ? value : typeof value === "string" ? parseDecimal(value) : null;
  if (parsed === null || !Number.isFinite(parsed) || parsed < 0 || parsed > max) return null;
  return integer ? Math.round(parsed) : parsed;
}

interface LegacyImport {
  logs: { exercise: string; day: string; entry: WorkoutLogEntry }[];
  measures: { day: string; values: DayMeasures }[];
}

/** Lê o backup do app Treino. O que não dá para ler (exercício que não existe aqui, data ou número inválidos) fica de fora. */
function parseLegacyBackup(text: string): LegacyImport | null {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return null;
  }
  const parsed = legacyBackupSchema.safeParse(json);
  if (!parsed.success) return null;

  // O app Treino tinha a elevação lateral da segunda em "cp-elevlat"; aqui ela mora no id da quarta. Por isso a
  // chave é exercício + dia: dois ids do arquivo podem cair no mesmo registro, e vale o último lido.
  const logsByKey = new Map<string, LegacyImport["logs"][number]>();
  for (const [legacyExercise, entries] of Object.entries(parsed.data.loads)) {
    const exercise = storedExerciseId(legacyExercise);
    if (!EXERCISE_INDEX.has(exercise) || !Array.isArray(entries)) continue;
    for (const item of entries) {
      if (!isRecord(item) || typeof item.d !== "string" || !isDateValue(item.d)) continue;
      const kg = legacyNumber(item.kg, 1000, false);
      const reps = legacyNumber(item.r, 1000, true);
      if (kg === null && reps === null) continue;
      logsByKey.set(`${exercise}|${item.d}`, { exercise, day: item.d, entry: { sets: [{ kg, reps }], note: null } });
    }
  }
  const logs = [...logsByKey.values()];

  const measures: LegacyImport["measures"] = [];
  for (const [day, raw] of Object.entries(parsed.data.measures)) {
    if (!isDateValue(day) || !isRecord(raw)) continue;
    const values: DayMeasures = {};
    for (const [legacyKey, key] of Object.entries(LEGACY_MEASURE_KEYS)) {
      const value = legacyNumber(raw[legacyKey], 1000, false);
      if (value) values[key] = value;
    }
    if (Object.keys(values).length > 0) measures.push({ day, values });
  }

  return { logs, measures };
}

/**
 * Junta o histórico do app Treino ao que já está aqui. Um dia que existe nos dois fica com o do arquivo, exercício
 * por exercício (e medida por medida); o resto não é tocado.
 */
export async function importLegacyBackup(text: string): Promise<{ error?: string; logs?: number; days?: number }> {
  const legacy = parseLegacyBackup(text);
  if (!legacy) return { error: "O arquivo não é um backup do app Treino." };
  if (legacy.logs.length === 0 && legacy.measures.length === 0) {
    return { error: "O arquivo não tem cargas nem medidas que o app reconheça." };
  }

  const current = workoutRepository.readWorkout();
  const measures = legacy.measures.map(({ day, values }) => ({ day, values: { ...current.measures[day], ...values } }));
  // A anotação feita aqui não existe no app antigo: ela fica.
  const logs = legacy.logs.map((item) => ({
    ...item,
    entry: { ...item.entry, note: current.logs[item.exercise]?.[item.day]?.note ?? null },
  }));
  await workoutRepository.mergeWorkout(logs, measures);
  return { logs: legacy.logs.length, days: new Set(legacy.logs.map((item) => item.day)).size };
}
