/**
 * Como as linhas do banco (`supabase/schema.sql`) viram os dados do app, e de volta. O que vem do banco
 * passa pelas validações do app: dado inválido lança erro em vez de virar vazio.
 */
import { assetsSchema } from "@/schemas/asset.schema";
import { storedExpensesSchema } from "@/schemas/expense.schema";
import { EMPTY_INCOME, incomeSchema } from "@/schemas/income.schema";
import { EMPTY_PORTFOLIO, portfolioSchema } from "@/schemas/investment.schema";
import { suggestionsSchema } from "@/schemas/suggestion.schema";
import { workoutSchema } from "@/schemas/workout.schema";
import type { Asset } from "@/types/asset";
import type { Expense } from "@/types/expense";
import type { DayEntry, Income, WorkedHours } from "@/types/income";
import type { Investment, Portfolio } from "@/types/investment";
import type { MonthKey } from "@/types/month";
import type { SuggestionBatch, Suggestions } from "@/types/suggestion";
import type { DayMeasures, Workout, WorkoutLogEntry } from "@/types/workout";

export interface ExpenseRow {
  id: string;
  kind: Expense["kind"];
  name: string;
  start_month: MonthKey;
  end_month: MonthKey | null;
  paid_months: MonthKey[];
  amount: number | null;
  installments: number | null;
  amounts: Record<MonthKey, number> | null;
  overrides: Record<MonthKey, number> | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface SettingsRow {
  hourly_rate: number;
  hours_per_day: number;
  cdi_rate: number;
  cdi_percent: number;
}

export interface WorkDayRow {
  day: string;
  amount: number;
  morning_minutes: number | null;
  afternoon_minutes: number | null;
}

export interface InvestmentRow {
  id: string;
  name: string;
  balances: Record<MonthKey, number>;
}

export interface AssetRow {
  id: string;
  asset_class: Asset["assetClass"];
  ticker: string;
  international_kind: Asset["internationalKind"];
  operations: Asset["operations"];
  manual_price: Asset["manualPrice"];
  manual_dividends: Asset["manualDividends"];
}

export function toExpenses(rows: ExpenseRow[]): Expense[] {
  // A validação descarta os campos que não são do tipo do gasto (nulos no banco).
  return storedExpensesSchema.parse(
    rows.map((row) => ({
      id: row.id,
      kind: row.kind,
      name: row.name,
      startMonth: row.start_month,
      endMonth: row.end_month,
      paidMonths: row.paid_months,
      amount: row.amount,
      installments: row.installments,
      amounts: row.amounts,
      overrides: row.overrides,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      deletedAt: row.deleted_at,
    }))
  );
}

export function fromExpense(expense: Expense): ExpenseRow {
  const isFixed = expense.kind === "fixed";
  return {
    id: expense.id,
    kind: expense.kind,
    name: expense.name,
    start_month: expense.startMonth,
    end_month: expense.endMonth,
    paid_months: expense.paidMonths,
    amount: isFixed ? null : expense.amount,
    installments: expense.kind === "installment" ? expense.installments : null,
    amounts: isFixed ? expense.amounts : null,
    overrides: isFixed ? expense.overrides : null,
    created_at: expense.createdAt,
    updated_at: expense.updatedAt,
    deleted_at: expense.deletedAt,
  };
}

/** `settings` é `null` para quem nunca mudou os padrões. */
export function toIncome(settings: SettingsRow | null, days: WorkDayRow[]): Income {
  const daily: Record<string, number> = {};
  const hours: Record<string, WorkedHours> = {};
  for (const row of days) {
    daily[row.day] = row.amount;
    if (row.morning_minutes !== null && row.afternoon_minutes !== null) {
      hours[row.day] = { morning: row.morning_minutes, afternoon: row.afternoon_minutes };
    }
  }
  return incomeSchema.parse({
    hourlyRate: settings?.hourly_rate ?? EMPTY_INCOME.hourlyRate,
    hoursPerDay: settings?.hours_per_day ?? EMPTY_INCOME.hoursPerDay,
    daily,
    hours,
  });
}

export function fromDayEntry(day: string, { amount, hours }: DayEntry): WorkDayRow {
  return {
    day,
    amount,
    morning_minutes: hours?.morning ?? null,
    afternoon_minutes: hours?.afternoon ?? null,
  };
}

export function toPortfolio(settings: SettingsRow | null, items: InvestmentRow[]): Portfolio {
  return portfolioSchema.parse({
    cdiRate: settings?.cdi_rate ?? EMPTY_PORTFOLIO.cdiRate,
    cdiPercent: settings?.cdi_percent ?? EMPTY_PORTFOLIO.cdiPercent,
    items,
  });
}

export function toAssets(rows: AssetRow[]): Asset[] {
  return assetsSchema.parse(
    rows.map((row) => ({
      id: row.id,
      assetClass: row.asset_class,
      ticker: row.ticker,
      internationalKind: row.international_kind,
      operations: row.operations,
      manualPrice: row.manual_price,
      manualDividends: row.manual_dividends,
    }))
  );
}

export function fromAsset(asset: Asset): AssetRow {
  return {
    id: asset.id,
    asset_class: asset.assetClass,
    ticker: asset.ticker,
    international_kind: asset.internationalKind,
    operations: asset.operations,
    manual_price: asset.manualPrice,
    manual_dividends: asset.manualDividends,
  };
}

export function fromInvestment({ id, name, balances }: Investment): InvestmentRow {
  return { id, name, balances };
}

export interface WorkoutLogRow {
  exercise: string;
  day: string;
  kg: number | null;
  reps: number | null;
}

export interface BodyMeasuresRow {
  day: string;
  measures: DayMeasures;
}

export function toWorkout(logs: WorkoutLogRow[], measures: BodyMeasuresRow[]): Workout {
  const byExercise: Record<string, Record<string, WorkoutLogEntry>> = {};
  for (const row of logs) {
    (byExercise[row.exercise] ??= {})[row.day] = { kg: row.kg, reps: row.reps };
  }
  return workoutSchema.parse({
    logs: byExercise,
    measures: Object.fromEntries(measures.map((row) => [row.day, row.measures])),
  });
}

export function fromLogEntry(exercise: string, day: string, { kg, reps }: WorkoutLogEntry): WorkoutLogRow {
  return { exercise, day, kg, reps };
}

export function fromMeasures(day: string, measures: DayMeasures): BodyMeasuresRow {
  return { day, measures };
}

export interface BuySuggestionRow {
  month: MonthKey;
  researched_at: string;
  items: SuggestionBatch["items"];
}

export function toSuggestions(rows: BuySuggestionRow[]): Suggestions {
  return suggestionsSchema.parse(
    Object.fromEntries(rows.map((row) => [row.month, { researchedAt: row.researched_at, items: row.items }]))
  );
}

export function fromSuggestionBatch(month: MonthKey, batch: SuggestionBatch): BuySuggestionRow {
  return { month, researched_at: batch.researchedAt, items: batch.items };
}
