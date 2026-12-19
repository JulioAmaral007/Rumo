/**
 * As consultas ao Supabase, do navegador. A row level security limita todas às linhas de quem está logado,
 * e `user_id` é preenchido pelo próprio banco.
 */
import { createClient } from "@/lib/supabase/client";
import type { BackupFile } from "@/schemas/backup.schema";
import type { WorkSettingsInput } from "@/schemas/income.schema";
import type { YieldSettingsInput } from "@/schemas/investment.schema";
import type { AppData } from "@/types/app-data";
import type { Asset } from "@/types/asset";
import type { Expense } from "@/types/expense";
import type { HouseBill, HouseBox, HousePurchase, HouseReceipt, HouseSettings } from "@/types/house";
import type { DayEntry } from "@/types/income";
import type { Investment } from "@/types/investment";
import type { MonthKey } from "@/types/month";
import type { SuggestionBatch } from "@/types/suggestion";
import type { DayMeasures, WorkoutLogEntry } from "@/types/workout";

import {
  fromAsset,
  fromDayEntry,
  fromExpense,
  fromHouseBill,
  fromHouseBox,
  fromHousePurchase,
  fromHouseReceipt,
  fromHouseSettings,
  fromInvestment,
  fromLogEntry,
  fromMeasures,
  fromSuggestionBatch,
  toAssets,
  toExpenses,
  toHouse,
  toIncome,
  toPortfolio,
  toSuggestions,
  toWorkout,
  type AssetRow,
  type BodyMeasuresRow,
  type BuySuggestionRow,
  type ExpenseRow,
  type HouseBillRow,
  type HouseBoxRow,
  type HousePurchaseRow,
  type HouseReceiptRow,
  type HouseSettingsRow,
  type InvestmentRow,
  type SettingsRow,
  type WorkDayRow,
  type WorkoutLogRow,
} from "./rows";

const PAGE_SIZE = 1000;

interface Page {
  data: unknown[] | null;
  error: Error | null;
  count: number | null;
}

/** A API devolve no máximo um tanto de linhas por vez, e os dias lançados passam disso com os anos. */
async function fetchAllRows<Row>(fetchPage: (from: number, to: number) => PromiseLike<Page>): Promise<Row[]> {
  const rows: Row[] = [];
  for (;;) {
    const { data, error, count } = await fetchPage(rows.length, rows.length + PAGE_SIZE - 1);
    if (error) throw error;
    const page = (data ?? []) as Row[];
    rows.push(...page);
    if (page.length === 0 || rows.length >= (count ?? 0)) return rows;
  }
}

function assertSaved({ error }: { error: Error | null }): void {
  if (error) throw error;
}

export async function fetchAppData(): Promise<AppData> {
  const supabase = createClient();
  const { data: auth, error: authError } = await supabase.auth.getSession();
  if (!auth.session && !authError) window.location.replace("/login");

  const exact = { count: "exact" } as const;
  const [
    expenses,
    days,
    investments,
    assets,
    workoutLogs,
    bodyMeasures,
    suggestions,
    settings,
    houseBills,
    housePurchases,
    houseReceipts,
    houseBoxes,
    houseSettings,
  ] = await Promise.all([
    fetchAllRows<ExpenseRow>((from, to) =>
      supabase.from("expenses").select("*", exact).order("created_at").order("id").range(from, to)
    ),
    fetchAllRows<WorkDayRow>((from, to) =>
      supabase.from("work_days").select("*", exact).order("day").range(from, to)
    ),
    fetchAllRows<InvestmentRow>((from, to) =>
      supabase.from("investments").select("*", exact).order("created_at").order("id").range(from, to)
    ),
    fetchAllRows<AssetRow>((from, to) =>
      supabase.from("assets").select("*", exact).order("created_at").order("id").range(from, to)
    ),
    fetchAllRows<WorkoutLogRow>((from, to) =>
      supabase.from("workout_logs").select("exercise, day, kg, reps", exact).order("day").order("exercise").range(from, to)
    ),
    fetchAllRows<BodyMeasuresRow>((from, to) =>
      supabase.from("body_measures").select("day, measures", exact).order("day").range(from, to)
    ),
    fetchAllRows<BuySuggestionRow>((from, to) =>
      supabase.from("buy_suggestions").select("month, researched_at, items", exact).order("month").range(from, to)
    ),
    supabase.from("user_settings").select("*").maybeSingle(),
    fetchAllRows<HouseBillRow>((from, to) =>
      supabase.from("house_bills").select("*", exact).order("created_at").order("id").range(from, to)
    ),
    fetchAllRows<HousePurchaseRow>((from, to) =>
      supabase.from("house_purchases").select("*", exact).order("day").order("id").range(from, to)
    ),
    fetchAllRows<HouseReceiptRow>((from, to) =>
      supabase.from("house_receipts").select("*", exact).order("day").order("id").range(from, to)
    ),
    fetchAllRows<HouseBoxRow>((from, to) =>
      supabase.from("house_boxes").select("*", exact).order("created_at").order("id").range(from, to)
    ),
    supabase.from("house_settings").select("*").maybeSingle(),
  ]);
  if (settings.error) throw settings.error;
  if (houseSettings.error) throw houseSettings.error;
  const settingsRow = settings.data as SettingsRow | null;

  return {
    expenses: toExpenses(expenses),
    income: toIncome(settingsRow, days),
    portfolio: toPortfolio(settingsRow, investments),
    assets: toAssets(assets),
    workout: toWorkout(workoutLogs, bodyMeasures),
    suggestions: toSuggestions(suggestions),
    house: toHouse(houseSettings.data as HouseSettingsRow | null, houseBills, housePurchases, houseReceipts, houseBoxes),
  };
}

export async function insertExpense(expense: Expense): Promise<void> {
  assertSaved(await createClient().from("expenses").insert(fromExpense(expense)));
}

export async function updateExpense(expense: Expense): Promise<void> {
  const { data, error } = await createClient()
    .from("expenses")
    .update(fromExpense(expense))
    .eq("id", expense.id)
    .select("id");
  if (error) throw error;
  // Sem linha alterada não há erro na API: o gasto sumiu do banco.
  if (data.length === 0) throw new Error("Gasto não encontrado no banco");
}

export async function upsertWorkDay(date: string, entry: DayEntry): Promise<void> {
  assertSaved(
    await createClient().from("work_days").upsert(fromDayEntry(date, entry), { onConflict: "user_id,day" })
  );
}

export async function deleteWorkDay(date: string): Promise<void> {
  assertSaved(await createClient().from("work_days").delete().eq("day", date));
}

/** Só as colunas enviadas mudam; numa conta nova, as outras ficam com o padrão do banco. */
async function upsertSettings(settings: Partial<SettingsRow>): Promise<void> {
  assertSaved(await createClient().from("user_settings").upsert(settings, { onConflict: "user_id" }));
}

export async function saveWorkSettings({ hourlyRate, hoursPerDay }: WorkSettingsInput): Promise<void> {
  await upsertSettings({ hourly_rate: hourlyRate, hours_per_day: hoursPerDay });
}

export async function saveYieldSettings({ cdiRate, cdiPercent }: YieldSettingsInput): Promise<void> {
  await upsertSettings({ cdi_rate: cdiRate, cdi_percent: cdiPercent });
}

export async function upsertInvestment(investment: Investment): Promise<void> {
  assertSaved(await createClient().from("investments").upsert(fromInvestment(investment)));
}

export async function deleteInvestment(id: string): Promise<void> {
  assertSaved(await createClient().from("investments").delete().eq("id", id));
}

export async function upsertAsset(asset: Asset): Promise<void> {
  assertSaved(await createClient().from("assets").upsert(fromAsset(asset)));
}

export async function deleteAsset(id: string): Promise<void> {
  assertSaved(await createClient().from("assets").delete().eq("id", id));
}

export async function upsertWorkoutLog(exercise: string, day: string, entry: WorkoutLogEntry): Promise<void> {
  assertSaved(
    await createClient().from("workout_logs").upsert(fromLogEntry(exercise, day, entry), {
      onConflict: "user_id,exercise,day",
    })
  );
}

export async function deleteWorkoutLog(exercise: string, day: string): Promise<void> {
  assertSaved(await createClient().from("workout_logs").delete().eq("exercise", exercise).eq("day", day));
}

export async function upsertBodyMeasures(day: string, measures: DayMeasures): Promise<void> {
  assertSaved(
    await createClient().from("body_measures").upsert(fromMeasures(day, measures), { onConflict: "user_id,day" })
  );
}

export async function deleteBodyMeasures(day: string): Promise<void> {
  assertSaved(await createClient().from("body_measures").delete().eq("day", day));
}

export async function upsertSuggestionBatch(month: MonthKey, batch: SuggestionBatch): Promise<void> {
  assertSaved(
    await createClient().from("buy_suggestions").upsert(fromSuggestionBatch(month, batch), { onConflict: "user_id,month" })
  );
}

export async function upsertHouseSettings(settings: HouseSettings): Promise<void> {
  assertSaved(
    await createClient().from("house_settings").upsert(fromHouseSettings(settings), { onConflict: "user_id" })
  );
}

export async function upsertHouseBill(bill: HouseBill): Promise<void> {
  assertSaved(await createClient().from("house_bills").upsert(fromHouseBill(bill)));
}

export async function deleteHouseBill(id: string): Promise<void> {
  assertSaved(await createClient().from("house_bills").delete().eq("id", id));
}

export async function upsertHousePurchase(purchase: HousePurchase): Promise<void> {
  assertSaved(await createClient().from("house_purchases").upsert(fromHousePurchase(purchase)));
}

export async function deleteHousePurchase(id: string): Promise<void> {
  assertSaved(await createClient().from("house_purchases").delete().eq("id", id));
}

export async function upsertHouseReceipt(receipt: HouseReceipt): Promise<void> {
  assertSaved(await createClient().from("house_receipts").upsert(fromHouseReceipt(receipt)));
}

export async function deleteHouseReceipt(id: string): Promise<void> {
  assertSaved(await createClient().from("house_receipts").delete().eq("id", id));
}

export async function upsertHouseBox(box: HouseBox): Promise<void> {
  assertSaved(await createClient().from("house_boxes").upsert(fromHouseBox(box)));
}

export async function deleteHouseBox(id: string): Promise<void> {
  assertSaved(await createClient().from("house_boxes").delete().eq("id", id));
}

const BATCH_SIZE = 500;

/** Muitas linhas de uma vez (importar o histórico do app Treino): em lotes, para a requisição não crescer sem limite. */
export async function upsertWorkoutBatch(
  logs: { exercise: string; day: string; entry: WorkoutLogEntry }[],
  measures: { day: string; values: DayMeasures }[]
): Promise<void> {
  const supabase = createClient();
  for (let start = 0; start < logs.length; start += BATCH_SIZE) {
    const rows = logs.slice(start, start + BATCH_SIZE).map((item) => fromLogEntry(item.exercise, item.day, item.entry));
    assertSaved(await supabase.from("workout_logs").upsert(rows, { onConflict: "user_id,exercise,day" }));
  }
  for (let start = 0; start < measures.length; start += BATCH_SIZE) {
    const rows = measures.slice(start, start + BATCH_SIZE).map((item) => fromMeasures(item.day, item.values));
    assertSaved(await supabase.from("body_measures").upsert(rows, { onConflict: "user_id,day" }));
  }
}

/** Troca tudo pelo backup numa única transação (`supabase/replace-data.sql`). */
export async function replaceData(backup: BackupFile): Promise<void> {
  assertSaved(await createClient().rpc("replace_data", { backup }));
}
