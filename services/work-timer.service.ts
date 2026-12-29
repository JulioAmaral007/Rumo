import type { WorkTimerState } from "@/schemas/work-timer.schema";
import { MAX_DAY_MINUTES } from "@/lib/hours";
import { round2 } from "@/lib/utils";

const MS_PER_MINUTE = 60_000;
const SECONDS_PER_MINUTE = 60;

/** Cronômetro sem hora de início para o dia. */
export function createTimer(date: string): WorkTimerState {
  return { date, startMinute: null };
}

/** Segundos desde a meia-noite, no horário local: é com o relógio que o tempo é contado, não com ticks. */
export function getSecondsOfDay(moment: Date): number {
  return moment.getHours() * 3600 + moment.getMinutes() * SECONDS_PER_MINUTE + moment.getSeconds();
}

/**
 * Quanto tempo passou desde a hora em que a pessoa disse que começou. Sem início, ou com um início que ainda não
 * chegou (digitado adiantado), é zero. Não para na meta: bater as 4h não impede de continuar trabalhando.
 */
export function getElapsedMs(startMinute: number | null, secondsOfDay: number): number {
  if (startMinute === null) return 0;
  return Math.max(0, secondsOfDay - startMinute * SECONDS_PER_MINUTE) * 1000;
}

/** O tempo que o relógio mostra: o que o dia já tinha (a manhã, à tarde) mais o do período em andamento. */
export function getDayElapsedMs(carriedMinutes: number, elapsedMs: number): number {
  return carriedMinutes * MS_PER_MINUTE + elapsedMs;
}

/** Quanto o tempo contado até agora já rende, com o valor da hora de hoje (o mesmo cálculo de `getHoursValue`). */
export function getElapsedValue(elapsedMs: number, hourlyRate: number): number {
  return round2((elapsedMs / MS_PER_MINUTE / 60) * hourlyRate);
}

/** Minutos trabalhados entre o início e a parada; `null` se a parada não é depois do início. */
export function getWorkedMinutes(startMinute: number, stopMinute: number): number | null {
  return stopMinute > startMinute ? stopMinute - startMinute : null;
}

/**
 * A hora do relógio (minutos desde a meia-noite) em que o tempo contado chega à meta: o início mais o que falta dela
 * além do que o dia já tinha (à tarde, a manhã). `null` sem início, quando a manhã sozinha já passou da meta ou quando
 * cairia depois da meia-noite (não há turno virando o dia).
 */
export function getGoalMinuteOfDay(
  startMinute: number | null,
  carriedMinutes: number,
  goalMinutes: number
): number | null {
  if (startMinute === null) return null;
  const missing = goalMinutes - carriedMinutes;
  if (missing <= 0) return null;
  const goalMinute = startMinute + missing;
  return goalMinute < MAX_DAY_MINUTES ? goalMinute : null;
}

export interface GoalProgress {
  /** 0 a 1: a barra nunca passa de cheia. */
  ratio: number;
  /** Minutos que faltam para a meta (0 depois dela). */
  remainingMinutes: number;
  reached: boolean;
  /** Minutos além da meta (0 antes dela): o relógio segue contando depois de batida. */
  extraMinutes: number;
}

export function getGoalProgress(elapsedMs: number, goalMinutes: number): GoalProgress {
  const minutes = Math.floor(elapsedMs / MS_PER_MINUTE);
  const goal = Math.max(0, goalMinutes);
  return {
    ratio: goal === 0 ? 0 : Math.min(1, elapsedMs / (goal * MS_PER_MINUTE)),
    remainingMinutes: Math.max(0, goal - minutes),
    reached: goal > 0 && minutes >= goal,
    extraMinutes: goal > 0 ? Math.max(0, minutes - goal) : 0,
  };
}
