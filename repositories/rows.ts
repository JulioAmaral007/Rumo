/**
 * Como as linhas do banco (`supabase/schema.sql`) viram os dados do app, e de volta. O que vem do banco
 * passa pelas validações do app: dado inválido lança erro em vez de virar vazio.
 */
import { assetsSchema } from "@/schemas/asset.schema";
import { storedExpensesSchema } from "@/schemas/expense.schema";
import { DEFAULT_HOUSE_SETTINGS, houseSchema, linkedHouseSchema } from "@/schemas/house.schema";
import { EMPTY_INCOME, incomeSchema } from "@/schemas/income.schema";
import { EMPTY_PAY_CYCLE, payCycleSchema } from "@/schemas/pay-cycle.schema";
import { EMPTY_PORTFOLIO, portfolioSchema } from "@/schemas/investment.schema";
import { priceHistorySchema } from "@/schemas/price-history.schema";
import { suggestionsSchema } from "@/schemas/suggestion.schema";
import { workoutSchema } from "@/schemas/workout.schema";
import type { Asset } from "@/types/asset";
import type { Expense } from "@/types/expense";
import type {
  House,
  HouseBill,
  HouseBox,
  HouseBoxDetails,
  HousePurchase,
  HouseReceipt,
  HouseRules,
  HouseSettings,
  LinkedHouse,
} from "@/types/house";
import type { DayEntry, Income, WorkedHours } from "@/types/income";
import type { Investment, Portfolio } from "@/types/investment";
import type { MonthKey } from "@/types/month";
import type { DayPrices, PriceHistory } from "@/types/price-history";
import type { SuggestionBatch, Suggestions } from "@/types/suggestion";
import type { DayMeasures, Workout, WorkoutLogEntry, WorkoutPlan, WorkoutSet } from "@/types/workout";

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
  pay_cycle: unknown;
  workout_plan: unknown;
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
  const income = incomeSchema.parse({
    hourlyRate: settings?.hourly_rate ?? EMPTY_INCOME.hourlyRate,
    hoursPerDay: settings?.hours_per_day ?? EMPTY_INCOME.hoursPerDay,
    daily,
    hours,
  });
  // Com a linha e sem a coluna (SQL por rodar), a leitura falha em vez de ignorar o ciclo configurado.
  return { ...income, payCycle: settings ? payCycleSchema.parse(settings.pay_cycle) : EMPTY_PAY_CYCLE };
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
  /** A série mais pesada do dia (ou a única, num registro de antes das séries). */
  kg: number | null;
  reps: number | null;
  sets: WorkoutSet[] | null;
  note: string | null;
}

export interface BodyMeasuresRow {
  day: string;
  measures: DayMeasures;
}

function toLogEntry({ kg, reps, sets, note }: WorkoutLogRow): WorkoutLogEntry {
  if (sets) return { sets, note };
  return { sets: kg === null && reps === null ? [] : [{ kg, reps }], note };
}

export function toWorkout(
  logs: WorkoutLogRow[],
  measures: BodyMeasuresRow[],
  settings: SettingsRow | null
): Workout {
  // Sem as colunas (o SQL por rodar, ou a `get_app_data` antiga), ler como se não houvesse séries faria a próxima
  // gravação apagar as que há no banco: melhor falhar.
  if (logs.some((row) => row.sets === undefined || row.note === undefined) || (settings && settings.workout_plan === undefined)) {
    throw new Error("Treino sem as colunas das séries: rode o add-workout-sets.sql e o add-app-data.sql");
  }
  const byExercise: Record<string, Record<string, WorkoutLogEntry>> = {};
  for (const row of logs) {
    (byExercise[row.exercise] ??= {})[row.day] = toLogEntry(row);
  }
  return workoutSchema.parse({
    logs: byExercise,
    measures: Object.fromEntries(measures.map((row) => [row.day, row.measures])),
    plan: settings?.workout_plan ?? null,
  });
}

export function fromLogEntry(exercise: string, day: string, { sets, note }: WorkoutLogEntry): WorkoutLogRow {
  const top = [...sets].sort((a, b) => (b.kg ?? 0) - (a.kg ?? 0) || (b.reps ?? 0) - (a.reps ?? 0))[0];
  return { exercise, day, kg: top?.kg ?? null, reps: top?.reps ?? null, sets: sets.length > 0 ? sets : null, note };
}

export function fromMeasures(day: string, measures: DayMeasures): BodyMeasuresRow {
  return { day, measures };
}

export function fromWorkoutPlan(plan: WorkoutPlan): Pick<SettingsRow, "workout_plan"> {
  return { workout_plan: plan };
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

export interface PriceHistoryRow {
  day: string;
  prices: DayPrices;
}

/** `null` (a tabela ainda não existe) é diferente de vazio: sem ela não se grava nada. */
export function toPriceHistory(rows: PriceHistoryRow[] | null): PriceHistory | null {
  return rows && priceHistorySchema.parse(Object.fromEntries(rows.map((row) => [row.day, row.prices])));
}

export function fromDayPrices(day: string, prices: DayPrices): PriceHistoryRow {
  return { day, prices };
}

export interface HouseSettingsRow {
  person_a: string;
  person_b: string;
  goal_market: number;
  goal_meat: number;
  goal_fuel: number;
  weekly_limit: number;
  paid: HouseSettings["paid"];
}

export interface HouseBillRow {
  id: string;
  flow: HouseBill["flow"];
  name: string;
  parent_id: string | null;
  is_variable: boolean;
  start_month: MonthKey;
  end_month: MonthKey | null;
  amounts: HouseBill["amounts"];
  overrides: HouseBill["overrides"];
  created_at: string;
}

export interface HousePurchaseRow {
  id: string;
  day: string;
  category: HousePurchase["category"];
  amount: number;
  note: string;
  installments: number;
  checked_months: MonthKey[];
  created_at: string;
}

export interface HouseReceiptRow {
  id: string;
  purchase_id: string;
  access_key: string | null;
  store_name: string;
  store_cnpj: string;
  day: string;
  total: number;
  items: HouseReceipt["items"];
  created_at: string;
}

export interface HouseBoxRow {
  id: string;
  name: string;
  opening_balance: number;
  target: number | null;
  covers_bill_id: string | null;
  entries: HouseBox["entries"];
  created_at: string;
}

export function toHouse(
  settings: HouseSettingsRow | null,
  bills: HouseBillRow[],
  purchases: HousePurchaseRow[],
  receipts: HouseReceiptRow[],
  boxes: HouseBoxRow[]
): House {
  return houseSchema.parse({
    // Sem a linha, a casa usa os ajustes padrão.
    settings: settings
      ? {
          people: [settings.person_a, settings.person_b],
          goals: { market: settings.goal_market, meat: settings.goal_meat, fuel: settings.goal_fuel },
          weeklyLimit: settings.weekly_limit,
          paid: settings.paid,
        }
      : DEFAULT_HOUSE_SETTINGS,
    bills: bills.map((row) => ({
      id: row.id,
      flow: row.flow,
      name: row.name,
      parentId: row.parent_id,
      isVariable: row.is_variable,
      startMonth: row.start_month,
      endMonth: row.end_month,
      amounts: row.amounts,
      overrides: row.overrides,
      createdAt: row.created_at,
    })),
    purchases: purchases.map((row) => ({
      id: row.id,
      date: row.day,
      category: row.category,
      amount: row.amount,
      note: row.note,
      installments: row.installments,
      checkedMonths: row.checked_months,
      createdAt: row.created_at,
    })),
    receipts: receipts.map((row) => ({
      id: row.id,
      purchaseId: row.purchase_id,
      accessKey: row.access_key,
      storeName: row.store_name,
      storeCnpj: row.store_cnpj,
      date: row.day,
      total: row.total,
      items: row.items,
      createdAt: row.created_at,
    })),
    boxes: boxes.map((row) => ({
      id: row.id,
      name: row.name,
      openingBalance: row.opening_balance,
      target: row.target,
      coversBillId: row.covers_bill_id,
      entries: row.entries,
      createdAt: row.created_at,
    })),
  });
}

/** O que `get_linked_house` devolve: as linhas da casa da outra conta. */
export interface LinkedHouseRow {
  /** Os dois faltam num `get_linked_house` anterior ao acesso à página, que só deixava ler. */
  house_id?: string;
  house_receipts?: HouseReceiptRow[];
  person: number;
  start_month: MonthKey;
  house_settings: HouseSettingsRow | null;
  house_bills: HouseBillRow[];
  house_purchases: HousePurchaseRow[];
  house_boxes: HouseBoxRow[];
}

export function toLinkedHouse(row: LinkedHouseRow | null): LinkedHouse | null {
  if (!row) return null;
  return linkedHouseSchema.parse({
    house: toHouse(
      row.house_settings,
      row.house_bills,
      row.house_purchases,
      row.house_receipts ?? [],
      row.house_boxes
    ),
    houseId: row.house_id ?? null,
    person: row.person,
    startMonth: row.start_month,
  });
}

/** Sem `paid`: salvar os ajustes não pode regravar quem já pagou com uma cópia antiga. */
export function fromHouseRules({ people, goals, weeklyLimit }: HouseRules): Omit<HouseSettingsRow, "paid"> {
  return {
    person_a: people[0],
    person_b: people[1],
    goal_market: goals.market,
    goal_meat: goals.meat,
    goal_fuel: goals.fuel,
    weekly_limit: weeklyLimit,
  };
}

export function fromHouseSettings(settings: HouseSettings): HouseSettingsRow {
  return { ...fromHouseRules(settings), paid: settings.paid };
}

export function fromHouseBill(bill: HouseBill): HouseBillRow {
  return {
    id: bill.id,
    flow: bill.flow,
    name: bill.name,
    parent_id: bill.parentId,
    is_variable: bill.isVariable,
    start_month: bill.startMonth,
    end_month: bill.endMonth,
    amounts: bill.amounts,
    overrides: bill.overrides,
    created_at: bill.createdAt,
  };
}

export function fromHousePurchase(purchase: HousePurchase): HousePurchaseRow {
  return {
    id: purchase.id,
    day: purchase.date,
    category: purchase.category,
    amount: purchase.amount,
    note: purchase.note,
    installments: purchase.installments,
    checked_months: purchase.checkedMonths,
    created_at: purchase.createdAt,
  };
}

export function fromHouseReceipt(receipt: HouseReceipt): HouseReceiptRow {
  return {
    id: receipt.id,
    purchase_id: receipt.purchaseId,
    access_key: receipt.accessKey,
    store_name: receipt.storeName,
    store_cnpj: receipt.storeCnpj,
    day: receipt.date,
    total: receipt.total,
    items: receipt.items,
    created_at: receipt.createdAt,
  };
}

/** Sem `entries`, pelo mesmo motivo: editar a caixinha não mexe nos depósitos. */
export function fromHouseBoxDetails(details: HouseBoxDetails): Omit<HouseBoxRow, "id" | "entries" | "created_at"> {
  return {
    name: details.name,
    opening_balance: details.openingBalance,
    target: details.target,
    covers_bill_id: details.coversBillId,
  };
}

export function fromHouseBox(box: HouseBox): HouseBoxRow {
  return { ...fromHouseBoxDetails(box), id: box.id, entries: box.entries, created_at: box.createdAt };
}
