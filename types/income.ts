import type { MonthKey } from "./month";

/** Valores que se repetem mês a mês, com reajustes e exceções (gastos fixos). */
export interface MonthlySchedule {
  /** Valor que passa a valer a partir de cada mês. */
  amounts: Record<MonthKey, number>;
  /** Valor diferente em um único mês. */
  overrides: Record<MonthKey, number>;
}

/** As horas feitas em um dia, em minutos. */
export interface WorkedHours {
  morning: number;
  afternoon: number;
}

/** O que está lançado em um dia. Lançamentos antigos têm só o valor. */
export interface DayEntry {
  amount: number;
  hours?: WorkedHours;
}

/** A renda de quem ganha por hora: a jornada combinada e o que foi ganho em cada dia. */
export interface Income {
  hourlyRate: number;
  hoursPerDay: number;
  /** Ganho de cada dia, por data "YYYY-MM-DD"; zero = não trabalhou (sem horas, folga planejada). */
  daily: Record<string, number>;
  /** As horas que deram origem ao ganho do dia, pela mesma data. Uma folga planejada não as tem. */
  hours: Record<string, WorkedHours>;
  /** Quando cada ciclo do salário fecha. */
  payCycle: PayCycleRules;
}

export interface PayCycleRules {
  /** Dia em que o ciclo fecha, a partir de cada mês; antes de qualquer mudança, o 25. */
  closingDays: Record<MonthKey, number>;
  /** Fechamento próprio de um ciclo só ("YYYY-MM-DD", dentro do mês dele). */
  ends: Record<MonthKey, string>;
}

/** O período que forma o salário de um mês: do dia seguinte ao fechamento anterior até o dele. */
export interface PayCycle {
  month: MonthKey;
  /** "YYYY-MM-DD" */
  start: string;
  end: string;
}

/** Renda contra gastos em um mês. */
export interface MonthBalance {
  month: MonthKey;
  /**
   * O salário do ciclo do mês: o que foi lançado mais a jornada dos dias ainda sem lançamento.
   * `null` só em meses passados sem nenhum lançamento.
   */
  income: number | null;
  /** Soma dos dias lançados no ciclo; `null` se não há nenhum. */
  earned: number | null;
  expenses: number;
  /** income − expenses: positivo sobra, negativo falta. */
  balance: number | null;
}

export interface EarningDay {
  date: string;
  /** Dia do mês (1–31). */
  day: number;
  /** `null` nos dias sem lançamento. */
  amount: number | null;
  /** `null` sem lançamento ou em lançamento antigo, feito em valor. */
  hours: WorkedHours | null;
  /** Quanto a jornada combinada prevê para o dia (zero no fim de semana, no feriado e na folga planejada). */
  planned: number;
  /** Folga planejada: o dia útil sai do plano, como um feriado. */
  isTimeOff: boolean;
  /** Nome do feriado nacional que cai de segunda a sexta; `null` nos outros dias. */
  holiday: string | null;
  /** Total lançado do início do ciclo até este dia. */
  accumulated: number;
  /** Como o previsto sobe: o lançado e, onde não há lançamento, o planejado. */
  projected: number;
}

/** Os ganhos de um ciclo. */
export interface CycleEarnings extends PayCycle {
  /** Todos os dias do ciclo, em ordem. */
  days: EarningDay[];
  total: number;
  /** Dias com ganho maior que zero. */
  workedDays: number;
  /** Média por dia trabalhado. */
  average: number;
  /** Salário previsto. */
  forecast: number;
  /** O previsto se todos os dias úteis tivessem exatamente a jornada combinada. */
  plan: number;
  /** Dias úteis do ciclo sem lançamento, passados ou não: todos contam no previsto. */
  openDays: number;
  /** Quantos dos `openDays` já passaram. */
  pendingDays: number;
  /** Mês passado sem nenhum lançamento: não se sabe o salário, e o previsto seria inventado. */
  isUnknown: boolean;
}

/** As horas do ciclo, em minutos: as lançadas e as que a jornada combinada prevê. */
export interface CycleHours {
  /** Manhã + tarde de cada dia que tem as horas guardadas. */
  logged: number;
  /** Cada dia útil do ciclo na jornada combinada. */
  planned: number;
  /** Lançado contra o plano, só nos dias com horas (o dia ainda sem lançamento conta como o plano): negativo está abaixo. */
  difference: number;
  /** Dias trabalhados lançados só em valor (antes das horas): ficam fora de `logged` e de `difference`. */
  withoutHours: number;
}

/** Quanto o que passou do dia normal já repôs dos dias que ficaram abaixo dele, no ciclo. */
export interface CycleRecovery {
  /** Quanto de excedente cobre cada dia que ficou abaixo, por data; sem a data = nada. */
  byDate: Record<string, number>;
  /** O que faltou, somando os dias lançados abaixo do dia normal. */
  lost: number;
  /** Quanto disso o excedente já cobriu. */
  recovered: number;
  /** Excedente que sobra depois de cobrir todos. */
  surplus: number;
}

/** A jornada que repõe, até o fim do ciclo, o que ainda falta dos dias abaixo do normal. */
export interface CatchUp {
  /** Dias úteis sem lançamento, de hoje até o fim do ciclo. */
  days: number;
  /** Quanto fazer em cada um deles, em minutos, já contando a jornada combinada. */
  minutesPerDay: number;
}

/** Quanto o salário do ciclo já cobre dos gastos do mês e o que ainda falta para isso. */
export interface Coverage {
  /** O que o já lançado não paga. */
  missing: number;
  /** Dia em que o lançado alcançou os gastos; `null` se ainda não alcançou. */
  coveredOn: string | null;
  /** Dia em que o previsto alcança os gastos; `null` se o ciclo não basta. */
  expectedOn: string | null;
  /** Dias úteis já lançados. */
  loggedDays: number;
  /** Dias úteis sem lançamento. */
  openDays: number;
  /** Quantos deles pagam o que falta; `null` quando nem todos bastam. */
  daysToCover: number | null;
}
