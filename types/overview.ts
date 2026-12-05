import type { MonthKey } from "./month";

/** O resultado de um mês cujo ciclo de salário já fechou: o que se previa, o que entrou e o que sobrou. */
export interface MonthClose {
  month: MonthKey;
  /** Primeiro e último dia do ciclo ("YYYY-MM-DD"). */
  start: string;
  end: string;
  /** O salário se todos os dias úteis tivessem a jornada combinada (com o valor da hora e a jornada de hoje). */
  planned: number;
  /** O que foi lançado no ciclo. */
  earned: number;
  /** earned − planned: positivo rendeu mais que o plano. */
  difference: number;
  expenses: number;
  /** O que o plano deixava sobrar: planned − expenses. */
  plannedLeft: number;
  /** O que de fato sobrou: earned − expenses. */
  left: number;
  /** Dias úteis do ciclo sem nenhum lançamento: contam como zero no "entrou". */
  unloggedDays: number;
  /** Dias úteis lançados como "não trabalhei". */
  daysOff: number;
  /** Dias com ganho (úteis ou não). */
  workedDays: number;
}

/** Quantos meses de gastos fixos o que se guardou sustenta. */
export interface Reserve {
  /** O que há guardado no mês (renda fixa, estimado). */
  saved: number;
  /** O que as ações, FIIs, ETFs e o Tesouro custaram: sem cotação, para não depender da brapi. */
  assetsAtCost: number;
  fixedMonthly: number;
  /** Fixos mais as parcelas do mês. */
  commitmentMonthly: number;
  /** `null` sem gastos fixos. */
  savedMonths: number | null;
  withAssetsMonths: number | null;
  /** O guardado contra fixos e parcelas juntos. */
  commitmentMonths: number | null;
  hasAnything: boolean;
}

/** Uma semana completa (segunda a domingo) com treino e trabalho. */
export interface TrainingWeek {
  /** A segunda-feira ("YYYY-MM-DD"). */
  start: string;
  /** Dias com ao menos um exercício registrado. */
  trainings: number;
  /** Horas trabalhadas, em minutos. */
  minutes: number;
}

export interface TrainingGroup {
  weeks: number;
  /** Média de minutos trabalhados por semana. */
  averageMinutes: number;
}

/** Semanas com mais treino contra semanas com menos: o que se vê, não o que causa. */
export interface TrainingComparison {
  /** Treinar em ao menos tantos dias da semana põe a semana no grupo "mais". */
  threshold: number;
  more: TrainingGroup;
  less: TrainingGroup;
}

export interface TrainingLink {
  /** As semanas que dá para comparar, da mais antiga para a mais nova. */
  weeks: TrainingWeek[];
  /** Quantas semanas são necessárias para começar a comparar. */
  needed: number;
  /** `null` com poucas semanas ou quando o treino foi sempre igual. */
  comparison: TrainingComparison | null;
  hasWorkout: boolean;
}
