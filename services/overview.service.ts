/** Leituras que cruzam as áreas do app (renda, gastos, guardado, treino). Tudo é calculado, nada é gravado. */
import { addDaysToDate, currentMonthKey } from "@/lib/month";
import { ceilToHundred, round2 } from "@/lib/utils";
import type { Asset, DividendSummary } from "@/types/asset";
import type { MonthSummary } from "@/types/expense";
import type { CycleEarnings, Income, PayCycleRules } from "@/types/income";
import type { Portfolio } from "@/types/investment";
import type {
  MonthClose,
  PassiveCoverage,
  Reserve,
  ReserveCheck,
  TrainingComparison,
  TrainingLink,
  TrainingWeek,
  TrainingWeekSummary,
} from "@/types/overview";
import type { MonthKey } from "@/types/month";
import type { Workout } from "@/types/workout";

import { getHolding } from "./asset.service";
import { isTimeOff } from "./income.service";
import { summarizePortfolio } from "./investment.service";
import { getPayMonth } from "./pay-cycle.service";
import { getFixedCostTotal, getReserveDeposit } from "./reserve-expense.service";
import { getPlan } from "./workout-plan.service";
import { getTrainedDates, getWeekDates } from "./workout.service";

// ---------------------------------------------------------------------------------------------------------------
// Fechamento do mês

/** O ciclo já fechou (passou do fechamento) e tem ao menos um lançamento: só então há o que comparar. */
function isCycleClosed(earnings: CycleEarnings, today: string): boolean {
  return earnings.end < today && !earnings.isUnknown;
}

/**
 * Previsto contra realidade de um mês fechado. O "previsto" é o plano: todos os dias úteis na jornada combinada.
 * Ele usa o valor da hora e a jornada de hoje, então um reajuste muda o plano dos meses antigos também.
 */
export function getMonthClose(earnings: CycleEarnings, summary: MonthSummary, today: string): MonthClose | null {
  if (!isCycleClosed(earnings, today)) return null;

  const workdays = earnings.days.filter((day) => day.planned > 0);
  return {
    month: earnings.month,
    start: earnings.start,
    end: earnings.end,
    planned: earnings.plan,
    earned: earnings.total,
    difference: round2(earnings.total - earnings.plan),
    expenses: summary.total,
    plannedLeft: round2(earnings.plan - summary.total),
    left: round2(earnings.total - summary.total),
    unloggedDays: workdays.filter((day) => day.amount === null).length,
    daysOff: workdays.filter((day) => day.amount === 0).length,
    workedDays: earnings.workedDays,
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Reserva de emergência

/**
 * De que mês é o guardado que se compara com os gastos de `month`. No mês do ciclo de hoje é o do calendário: depois do
 * fechamento do salário o painel já está no mês seguinte, mas o dinheiro que existe é o de agora.
 */
export function getSavingsMonth(month: MonthKey, rules: PayCycleRules, today: string): MonthKey {
  return month === getPayMonth(today, rules) ? currentMonthKey(today) : month;
}

const monthsOf = (amount: number, monthly: number) => (monthly > 0 ? amount / monthly : null);

/**
 * Quantos meses de gastos fixos o patrimônio sustenta. O "guardado" é o que rende o CDI (o que dá para sacar sem
 * perder); as ações e fundos entram pelo que custaram, porque a cotação é buscada só na tela de investimentos.
 * `savingsMonth` é o mês do guardado (`getSavingsMonth`); os gastos são os de `summary`.
 */
export function getReserve(portfolio: Portfolio, assets: Asset[], summary: MonthSummary, savingsMonth: MonthKey): Reserve {
  const saved = summarizePortfolio(portfolio, savingsMonth).total;
  const assetsAtCost = round2(assets.reduce((sum, asset) => sum + getHolding(asset.operations).cost, 0));
  // O que se guarda não é custo: sem renda, não precisaria ser pago.
  const fixedMonthly = getFixedCostTotal(summary);
  // Nas contas da reserva o gasto do mês sobe para a centena seguinte (2914,97 vira 3000; pedido do dono, 2026-12-21).
  const commitmentMonthly = ceilToHundred(fixedMonthly + summary.installmentTotal);

  return {
    saved,
    assetsAtCost,
    fixedMonthly,
    monthlyDeposit: getReserveDeposit(summary),
    commitmentMonthly,
    savedMonths: monthsOf(saved, fixedMonthly),
    withAssetsMonths: monthsOf(saved + assetsAtCost, fixedMonthly),
    commitmentMonths: monthsOf(saved, commitmentMonthly),
    commitmentWithAssetsMonths: monthsOf(saved + assetsAtCost, commitmentMonthly),
    hasAnything: saved > 0 || assetsAtCost > 0,
  };
}

/**
 * O piso da reserva: 6 meses de gastos fixos mais as parcelas, enquanto houver parcelas (pedido do dono, 2026-12-10:
 * elas também saem do bolso num mês sem trabalho). Quem ganha por hora tem renda irregular, e a regra que se costuma
 * dizer para isso é de 6 a 12 meses (3 a 6 é a de quem tem renda fixa). É uma regra prática, fixa como os limites da
 * carteira.
 */
export const RESERVE_FLOOR_MONTHS = 6;

/** Só o guardado a CDI conta (o que dá para sacar sem perder). `null` sem gastos fixos: não há o que medir. */
export function getReserveCheck(reserve: Reserve): ReserveCheck | null {
  if (reserve.commitmentMonths === null || reserve.fixedMonthly <= 0) return null;
  const monthly = reserve.commitmentMonthly;
  const missing = Math.max(0, Math.ceil((RESERVE_FLOOR_MONTHS * monthly - reserve.saved) * 100 - 1e-6) / 100);
  return {
    floorMonths: RESERVE_FLOOR_MONTHS,
    months: reserve.commitmentMonths,
    isOk: missing === 0,
    missing,
    monthly,
    // Os dois já arredondados: sem parcelas o total é igual aos fixos, e só o arredondamento não pode contar como parcela.
    withInstallments: monthly > ceilToHundred(reserve.fixedMonthly),
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Proventos e gastos fixos

/**
 * Quanto dos gastos fixos do mês os proventos já pagos cobrem. A média parte do primeiro mês com provento nos 12
 * últimos, e não de 12 fixos: quem começou há 4 meses não deve ver a média diluída por meses em que nem tinha ativo.
 * Só o recebido conta (o anunciado ainda pode mudar) e o valor é bruto, como no card de proventos.
 */
export function getPassiveCoverage(dividends: DividendSummary, fixedMonthly: number): PassiveCoverage {
  const firstIndex = dividends.history.findIndex((item) => item.received > 0);
  if (firstIndex === -1) return { monthlyAverage: 0, monthsCounted: 0, fixedMonthly, share: null };

  const monthsCounted = dividends.history.length - firstIndex;
  const received = dividends.history.slice(firstIndex).reduce((total, item) => total + item.received, 0);
  const monthlyAverage = round2(received / monthsCounted);
  return {
    monthlyAverage,
    monthsCounted,
    fixedMonthly,
    share: fixedMonthly > 0 ? monthlyAverage / fixedMonthly : null,
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Treino e trabalho

/** Quantas semanas completas pedem para comparar, e quantas olhar para trás. */
const NEEDED_WEEKS = 6;
const LOOKBACK_WEEKS = 12;
/** Uma semana com menos dias lançados que isso não diz quanto se trabalhou nela. */
const MIN_LOGGED_DAYS = 3;
/** Cada grupo da comparação precisa de pelo menos tantas semanas. */
const MIN_GROUP_WEEKS = 2;

/** Os minutos trabalhados em um dia: as horas lançadas ou, em lançamento antigo, o valor pela hora. */
function getDayMinutes(income: Income, date: string): number {
  const hours = income.hours[date];
  if (hours) return hours.morning + hours.afternoon;
  const amount = income.daily[date] ?? 0;
  return income.hourlyRate > 0 ? Math.round((amount / income.hourlyRate) * 60) : 0;
}

function averageMinutes(weeks: TrainingWeek[]): number {
  return Math.round(weeks.reduce((sum, week) => sum + week.minutes, 0) / weeks.length);
}

/** Divide as semanas em "treinou mais" e "treinou menos" no primeiro corte que deixa ao menos duas em cada. */
function compareWeeks(weeks: TrainingWeek[]): TrainingComparison | null {
  const counts = weeks.map((week) => week.trainings).sort((a, b) => a - b);
  const maxCount = counts.at(-1) ?? 0;

  // Parte da mediana e sobe: com muitos empates no mínimo, o corte da mediana deixaria o grupo "menos" vazio.
  for (let threshold = counts[Math.floor(counts.length / 2)]; threshold <= maxCount; threshold++) {
    const more = weeks.filter((week) => week.trainings >= threshold);
    const less = weeks.filter((week) => week.trainings < threshold);
    if (more.length >= MIN_GROUP_WEEKS && less.length >= MIN_GROUP_WEEKS) {
      return {
        threshold,
        more: { weeks: more.length, averageMinutes: averageMinutes(more) },
        less: { weeks: less.length, averageMinutes: averageMinutes(less) },
      };
    }
  }
  return null;
}

/**
 * O treino de cada uma das últimas semanas completas contra as horas trabalhadas nelas. Só entram semanas depois do
 * primeiro treino registrado (antes disso o zero seria falta de registro, não de treino) e com dias lançados.
 * Semanas, e não meses, para haver o que comparar já nas primeiras semanas de uso.
 */
export function getTrainingLink(workout: Workout, income: Income, today: string): TrainingLink {
  const trained = getTrainedDates(workout);
  const firstTraining = [...trained].sort()[0];
  const base = { needed: NEEDED_WEEKS, hasWorkout: trained.size > 0 };
  if (!firstTraining) return { ...base, weeks: [], comparison: null };

  const firstWeek = getWeekDates(firstTraining)[0];
  const thisMonday = getWeekDates(today)[0];
  const weeks: TrainingWeek[] = [];

  for (let back = LOOKBACK_WEEKS; back >= 1; back--) {
    const start = addDaysToDate(thisMonday, -7 * back);
    if (start < firstWeek) continue;
    const dates = Array.from({ length: 7 }, (_, index) => addDaysToDate(start, index));
    if (dates.filter((date) => income.daily[date] !== undefined && !isTimeOff(income, date)).length < MIN_LOGGED_DAYS) continue;
    weeks.push({
      start,
      trainings: dates.filter((date) => trained.has(date)).length,
      minutes: dates.reduce((sum, date) => sum + getDayMinutes(income, date), 0),
    });
  }

  return { ...base, weeks, comparison: weeks.length >= NEEDED_WEEKS ? compareWeeks(weeks) : null };
}

/** Quantas semanas "Treino e trabalho" mostra: a de agora e as duas antes dela. */
const RECENT_WEEKS = 3;

/** As horas trabalhadas e os treinos das últimas semanas, da mais antiga para a de agora. */
export function getRecentTrainingWeeks(workout: Workout, income: Income, today: string): TrainingWeekSummary[] {
  const trained = getTrainedDates(workout);
  const planned = getPlan(workout).week.filter(Boolean).length;
  const thisMonday = getWeekDates(today)[0];

  return Array.from({ length: RECENT_WEEKS }, (_, index) => {
    const start = addDaysToDate(thisMonday, -7 * (RECENT_WEEKS - 1 - index));
    const dates = getWeekDates(start);
    return {
      start,
      end: dates[6],
      trainings: dates.filter((date) => trained.has(date)).length,
      planned,
      minutes: dates.reduce((sum, date) => sum + getDayMinutes(income, date), 0),
      isCurrent: start === thisMonday,
    };
  });
}
