/** Treino: cargas por exercício e medidas do corpo. As contas daqui são puras; as gravações vão pelo repositório. */
import { parseDecimal } from "@/lib/decimal";
import { addDaysToDate, dayMonthLabel, isDateValue, weekdayOfDate } from "@/lib/month";
import { roundToHalf } from "@/lib/utils";
import { EXERCISE_INDEX, WEEK_PLAN, exerciseIdOf, getSession, storedExerciseId } from "@/lib/workout/plan";
import { isPostureLogId } from "@/lib/workout/posture";
import * as workoutRepository from "@/repositories/workout.repository";
import { legacyBackupSchema, type LogEntryInput, type MeasuresInput } from "@/schemas/workout.schema";
import type {
  DayMeasures,
  ExerciseLog,
  HistoryDay,
  MeasureKey,
  SeriesPoint,
  Workout,
  WorkoutLogEntry,
} from "@/types/workout";

/** Sempre o mesmo objeto para um exercício sem registro: quem recebe por props não redesenha à toa. */
const NO_LOG: ExerciseLog = {};

export function getExerciseLog(workout: Workout, exerciseId: string): ExerciseLog {
  return workout.logs[exerciseId] ?? NO_LOG;
}

/** Os dias de um registro, do mais novo ao mais antigo. */
function datesNewestFirst(log: ExerciseLog): string[] {
  return Object.keys(log).sort().reverse();
}

/** O topo da faixa de repetições: "8–12" → 12. */
export function topOfRange(reps: string): number {
  const numbers = reps.match(/\d+/g);
  return numbers ? Number(numbers[numbers.length - 1]) : 0;
}

/** A carga de trabalho de referência: a do dia na tela, senão a do último treino com carga até ele. */
export function getWorkKg(log: ExerciseLog, date: string): number | null {
  const withLoad = datesNewestFirst(log).filter((item) => item <= date && (log[item].kg ?? 0) > 0);
  const reference = withLoad[0];
  return reference ? log[reference].kg : null;
}

/** "50% × 6–8" vira "50% (20 kg) × 6–8" quando há uma carga de referência. */
export function withWarmupWeights(text: string, workKg: number | null): string {
  if (!workKg) return text;
  return text.replace(/(\d+)%/g, (match, percent: string) => {
    const kg = String(roundToHalf((workKg * Number(percent)) / 100)).replace(".", ",");
    return `${match} (${kg} kg)`;
  });
}

/** O último treino antes do dia na tela: o número a bater. */
export function getPrevious(log: ExerciseLog, date: string): { date: string; entry: WorkoutLogEntry } | null {
  const previous = datesNewestFirst(log).find((item) => item < date);
  return previous ? { date: previous, entry: log[previous] } : null;
}

/** Os últimos `limit` treinos do exercício com carga, do mais novo ao mais antigo, para a lista de cada exercício. */
export function getRecentSessions(log: ExerciseLog, limit: number): { date: string; entry: WorkoutLogEntry }[] {
  return datesNewestFirst(log)
    .slice(0, limit)
    .map((date) => ({ date, entry: log[date] }));
}

export function getMeasureSeries(measures: Workout["measures"], key: MeasureKey): SeriesPoint[] {
  return Object.keys(measures)
    .sort()
    .flatMap((date) => {
      const value = measures[date][key];
      return value ? [{ date, value, reps: null }] : [];
    });
}

/** A medida anterior a `date` (a mais recente de um dia diferente), para comparar com a de hoje. */
export function getMeasureBefore(measures: Workout["measures"], key: MeasureKey, date: string): SeriesPoint | null {
  return getMeasureSeries(measures, key).filter((point) => point.date < date).at(-1) ?? null;
}

/** Os sete dias da semana de `today`, de segunda a domingo. */
export function getWeekDates(today: string): string[] {
  const sinceMonday = (weekdayOfDate(today) + 6) % 7;
  const monday = addDaysToDate(today, -sinceMonday);
  return Array.from({ length: 7 }, (_, index) => addDaysToDate(monday, index));
}

/** Os dias em que há ao menos um registro do treino. Marcar só a postura não é ter treinado. */
export function getTrainedDates(workout: Workout): ReadonlySet<string> {
  const dates = new Set<string>();
  for (const [id, log] of Object.entries(workout.logs)) {
    if (isPostureLogId(id)) continue;
    for (const date of Object.keys(log)) dates.add(date);
  }
  return dates;
}

/**
 * Quanto da sessão de cada dia útil da semana já foi registrado (0 a 1: exercícios com registro no dia ÷ exercícios da
 * sessão), por data. Sábado e domingo não têm sessão e ficam de fora.
 */
export function getWeekProgress(workout: Workout, weekDates: readonly string[]): Record<string, number> {
  const progress: Record<string, number> = {};
  for (const { weekday, session } of WEEK_PLAN) {
    const date = weekDates[(weekday + 6) % 7];
    const { exercises, id } = getSession(session);
    if (!date || exercises.length === 0) continue;
    const logged = exercises.filter((exercise) => workout.logs[exerciseIdOf(id, exercise.key)]?.[date] !== undefined);
    progress[date] = logged.length / exercises.length;
  }
  return progress;
}

/** Os últimos `limit` dias de treino, com o que foi feito em cada um, na ordem do plano. */
export function getHistory(workout: Workout, limit: number): HistoryDay[] {
  const byDate = new Map<string, HistoryDay["lines"]>();
  for (const [id, log] of Object.entries(workout.logs)) {
    const planned = EXERCISE_INDEX.get(id);
    // Um exercício que saiu do plano continua no banco, mas não tem nome nem lugar aqui.
    if (!planned) continue;
    for (const [date, entry] of Object.entries(log)) {
      const lines = byDate.get(date) ?? [];
      lines.push({ id, name: planned.name, entry });
      byDate.set(date, lines);
    }
  }

  return [...byDate.keys()]
    .sort()
    .reverse()
    .slice(0, limit)
    .map((date) => {
      const lines = (byDate.get(date) ?? []).sort(
        (a, b) => (EXERCISE_INDEX.get(a.id)?.order ?? 0) - (EXERCISE_INDEX.get(b.id)?.order ?? 0)
      );
      return { date, session: EXERCISE_INDEX.get(lines[0].id)?.session.tab ?? "", lines };
    });
}

/** "42,5 kg × 10": o que se fez, para uma linha. */
export function describeEntry({ kg, reps }: WorkoutLogEntry): string {
  const load = kg === null ? "—" : `${String(kg).replace(".", ",")} kg`;
  return reps === null ? load : `${load} × ${reps}`;
}

/** Todo o registro em texto, do dia mais antigo ao mais novo, para colar onde a pessoa quiser. */
export function historyAsText(workout: Workout): string {
  const days = getHistory(workout, Number.POSITIVE_INFINITY).reverse();
  if (days.length === 0) return "Nenhum registro.";
  return days
    .map(({ date, session, lines }) => {
      const rows = lines.map(({ name, entry }) => `  ${name} — ${describeEntry(entry)}`);
      return [`${dayMonthLabel(date)} · ${session}`, ...rows].join("\n");
    })
    .join("\n\n");
}

export async function saveEntry({ exercise, date, kg, reps }: LogEntryInput): Promise<void> {
  // Sem carga nem repetições, não há o que guardar: o registro do dia some.
  await workoutRepository.saveLogEntry(exercise, date, kg === null && reps === null ? null : { kg, reps });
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
      if (kg !== null || reps !== null) logsByKey.set(`${exercise}|${item.d}`, { exercise, day: item.d, entry: { kg, reps } });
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
  await workoutRepository.mergeWorkout(legacy.logs, measures);
  return { logs: legacy.logs.length, days: new Set(legacy.logs.map((item) => item.day)).size };
}
