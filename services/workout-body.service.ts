/**
 * Corpo: o peso em média de 7 dias e o ritmo de ganho, e quanto as outras medidas mudaram. Puro. Para ganho de
 * massa o peso é a primeira métrica; a cintura e as medidas de braço e coxa dizem se o ganho é músculo.
 */
import { addDaysToDate, daysBetweenDates } from "@/lib/month";
import { MEASURE_KEYS } from "@/schemas/workout.schema";
import type { MeasureKey, MeasureTable, SeriesPoint, WeightTrend, Workout } from "@/types/workout";

/** Ganho de peso por semana, em fração do peso, que costuma ser apontado como ganho magro (0,25% a 0,5%). */
const WEEKLY_GAIN = { min: 0.0025, max: 0.005 } as const;

/** O ritmo olha os últimos 28 dias e pede ao menos 3 medições espalhadas por 10 dias ou mais. */
const TREND_DAYS = 28;
const TREND_MIN_READINGS = 3;
const TREND_MIN_SPAN_DAYS = 10;
const AVERAGE_DAYS = 7;

function seriesOf(measures: Workout["measures"], key: MeasureKey): SeriesPoint[] {
  return Object.keys(measures)
    .sort()
    .flatMap((date) => {
      const value = measures[date][key];
      return value ? [{ date, value }] : [];
    });
}

function roundTo(value: number, digits: number): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

/** Inclinação da reta que melhor passa pelos pontos, em kg por dia. */
function slopePerDay(points: readonly SeriesPoint[]): number {
  const first = points[0].date;
  const xs = points.map((point) => daysBetweenDates(first, point.date));
  const meanX = xs.reduce((sum, x) => sum + x, 0) / points.length;
  const meanY = points.reduce((sum, point) => sum + point.value, 0) / points.length;
  let covariance = 0;
  let variance = 0;
  points.forEach((point, index) => {
    covariance += (xs[index] - meanX) * (point.value - meanY);
    variance += (xs[index] - meanX) ** 2;
  });
  return variance === 0 ? 0 : covariance / variance;
}

/**
 * O peso de agora (média das medições dos 7 dias até a última, que uma pesagem só engana) e o ritmo em kg por
 * semana. Sem peso registrado, `null`.
 */
export function getWeightTrend(measures: Workout["measures"]): WeightTrend | null {
  const points = seriesOf(measures, "weight");
  const latest = points.at(-1);
  if (!latest) return null;

  const recent = points.filter((point) => point.date >= addDaysToDate(latest.date, -(AVERAGE_DAYS - 1)));
  const average = roundTo(recent.reduce((sum, point) => sum + point.value, 0) / recent.length, 1);

  const window = points.filter((point) => point.date >= addDaysToDate(latest.date, -TREND_DAYS));
  const spansEnough = window.length > 0 && daysBetweenDates(window[0].date, latest.date) >= TREND_MIN_SPAN_DAYS;
  const perWeek =
    window.length >= TREND_MIN_READINGS && spansEnough ? roundTo(slopePerDay(window) * 7, 2) : null;

  const band = { min: roundTo(average * WEEKLY_GAIN.min, 2), max: roundTo(average * WEEKLY_GAIN.max, 2) };
  const status = perWeek === null ? null : perWeek < band.min ? "low" : perWeek > band.max ? "high" : "in";
  return { average, asOf: latest.date, perWeek, band, status };
}

/** Quantas medições antigas a tabela mostra ao lado da de hoje. */
const TABLE_COLUMNS = 2;

/** A mudança desde o primeiro valor mostrado até `current` (o de hoje ou, sem ele, o último). */
export function getMeasureDelta(past: readonly (number | null)[], current: number | null): number | null {
  const known = past.filter((value): value is number => value !== null);
  const latest = current ?? known.at(-1);
  const first = known[0];
  if (latest === undefined || first === undefined || (current === null && known.length < 2)) return null;
  return roundTo(latest - first, 2);
}

/** As últimas medições antes de `today`, a de hoje e a mudança de cada medida. */
export function getMeasureTable(measures: Workout["measures"], today: string): MeasureTable {
  const before = Object.keys(measures)
    .filter((date) => date < today)
    .sort();
  // As colunas são os dias de fita métrica: uma pesagem avulsa não pode apagar a comparação das medidas.
  const taped = before.filter((date) => Object.keys(measures[date]).some((key) => key !== "weight"));
  const dates = (taped.length > 0 ? taped : before).slice(-TABLE_COLUMNS);
  const rows = Object.fromEntries(
    MEASURE_KEYS.map((key) => {
      const past = dates.map((date) => measures[date][key] ?? null);
      const current = measures[today]?.[key] ?? null;
      return [key, { past, today: current, change: getMeasureDelta(past, current) }];
    })
  ) as MeasureTable["rows"];
  return { dates, rows };
}
