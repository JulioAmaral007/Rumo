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
import type {
  BoxEntry,
  HouseBill,
  HouseBox,
  HouseBoxDetails,
  HousePurchase,
  HouseReceipt,
  HouseRules,
  HouseSettings,
} from "@/types/house";
import type { DayEntry, PayCycleRules } from "@/types/income";
import type { Investment } from "@/types/investment";
import type { MonthKey } from "@/types/month";
import type { DayPrices } from "@/types/price-history";
import type { SuggestionBatch } from "@/types/suggestion";
import type { DayMeasures, WorkoutLogEntry, WorkoutPlan } from "@/types/workout";

import {
  fromAsset,
  fromDayEntry,
  fromDayPrices,
  fromExpense,
  fromHouseBill,
  fromHouseBox,
  fromHouseBoxDetails,
  fromHousePurchase,
  fromHouseReceipt,
  fromHouseRules,
  fromHouseSettings,
  fromInvestment,
  fromLogEntry,
  fromMeasures,
  fromWorkoutPlan,
  fromSuggestionBatch,
  toAssets,
  toExpenses,
  toHouse,
  toIncome,
  toLinkedHouse,
  toPortfolio,
  toPriceHistory,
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
  type LinkedHouseRow,
  type PriceHistoryRow,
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

/** Tudo o que a conta tem, linha a linha, como vem do banco. */
interface AppDataRows {
  expenses: ExpenseRow[];
  work_days: WorkDayRow[];
  investments: InvestmentRow[];
  assets: AssetRow[];
  workout_logs: WorkoutLogRow[];
  body_measures: BodyMeasuresRow[];
  buy_suggestions: BuySuggestionRow[];
  /** Ausente (ou `null`) enquanto o `add-price-history.sql` ou o `add-app-data.sql` novo não rodou. */
  price_history?: PriceHistoryRow[] | null;
  user_settings: SettingsRow | null;
  house_bills: HouseBillRow[];
  house_purchases: HousePurchaseRow[];
  house_receipts: HouseReceiptRow[];
  house_boxes: HouseBoxRow[];
  house_settings: HouseSettingsRow | null;
  /** Ausente numa `get_app_data` de antes do vínculo com a casa. */
  linked_house?: LinkedHouseRow | null;
}

type ListTable = Exclude<
  keyof AppDataRows,
  "user_settings" | "house_settings" | "linked_house"
>;

/**
 * Colunas e ordem de cada lista: só o que `rows.ts` lê (sem `user_id`). Iguais às de `get_app_data`
 * (`supabase/add-app-data.sql`): mudando aqui, mude lá.
 */
const TABLE_QUERIES: Record<ListTable, { columns: string; order: string[] }> = {
  expenses: {
    columns:
      "id, kind, name, start_month, end_month, paid_months, amount, installments, amounts, overrides, created_at, updated_at, deleted_at",
    order: ["created_at", "id"],
  },
  work_days: { columns: "day, amount, morning_minutes, afternoon_minutes", order: ["day"] },
  investments: { columns: "id, name, balances", order: ["created_at", "id"] },
  assets: {
    columns: "id, asset_class, ticker, international_kind, operations, manual_price, manual_dividends",
    order: ["created_at", "id"],
  },
  workout_logs: { columns: "exercise, day, kg, reps, sets, note", order: ["day", "exercise"] },
  body_measures: { columns: "day, measures", order: ["day"] },
  buy_suggestions: { columns: "month, researched_at, items", order: ["month"] },
  price_history: { columns: "day, prices", order: ["day"] },
  house_bills: {
    columns: "id, flow, name, parent_id, is_variable, start_month, end_month, amounts, overrides, created_at",
    order: ["created_at", "id"],
  },
  house_purchases: {
    columns: "id, day, category, amount, note, installments, checked_months, created_at",
    order: ["day", "id"],
  },
  house_receipts: {
    columns: "id, purchase_id, access_key, store_name, store_cnpj, day, total, items, created_at",
    order: ["day", "id"],
  },
  house_boxes: {
    columns: "id, name, opening_balance, target, covers_bill_id, entries, created_at",
    order: ["created_at", "id"],
  },
};

const SETTINGS_COLUMNS = "hourly_rate, hours_per_day, cdi_rate, cdi_percent, pay_cycle, workout_plan";
const HOUSE_SETTINGS_COLUMNS = "person_a, person_b, goal_market, goal_meat, goal_fuel, weekly_limit, paid";

/** O PostgREST responde assim quando a função não existe (o SQL que a cria ainda não rodou). */
const FUNCTION_NOT_FOUND = "PGRST202";

/** E assim quando é a tabela que falta: pelo cache do esquema dele ou pelo próprio Postgres. */
const TABLE_NOT_FOUND = ["PGRST205", "42P01"];

type Client = ReturnType<typeof createClient>;

/**
 * Uma tabela, em páginas. `ownerId` fica só com as linhas daquela conta: nas da casa a conta ligada também enxerga as
 * da outra, que chegam à parte, por `get_linked_house`.
 */
function fetchList<Row>(supabase: Client, table: ListTable, ownerId?: string): Promise<Row[]> {
  const { columns, order } = TABLE_QUERIES[table];
  return fetchAllRows<Row>((from, to) => {
    let query = supabase.from(table).select(columns, { count: "exact" });
    if (ownerId) query = query.eq("user_id", ownerId);
    for (const column of order) query = query.order(column);
    return query.range(from, to);
  });
}

async function fetchSingle<Row>(
  supabase: Client,
  table: "user_settings" | "house_settings",
  columns: string,
  ownerId?: string
) {
  let query = supabase.from(table).select(columns);
  if (ownerId) query = query.eq("user_id", ownerId);
  const { data, error } = await query.maybeSingle();
  if (error) throw error;
  // Com as colunas numa variável, o cliente não infere o tipo; a linha é conferida pelo zod em `rows.ts`.
  return data as unknown as Row | null;
}

/** A casa ligada a esta conta. Sem o `add-house-link.sql` a função não existe: é o mesmo que não ter vínculo. */
async function fetchLinkedHouse(supabase: Client): Promise<LinkedHouseRow | null> {
  const { data, error } = await supabase.rpc("get_linked_house");
  if (error?.code === FUNCTION_NOT_FOUND) return null;
  if (error) throw error;
  // O formato é conferido pelo zod em `rows.ts`.
  return data as LinkedHouseRow | null;
}

/** O histórico de preços. Sem o `add-price-history.sql` a tabela não existe, e o app segue sem ele. */
async function fetchPriceHistory(supabase: Client): Promise<PriceHistoryRow[] | null> {
  try {
    return await fetchList<PriceHistoryRow>(supabase, "price_history");
  } catch (error: unknown) {
    const code = typeof error === "object" && error !== null && "code" in error ? error.code : null;
    if (typeof code === "string" && TABLE_NOT_FOUND.includes(code)) return null;
    throw error;
  }
}

/** O caminho antigo, uma requisição por tabela: só enquanto o banco não tem `get_app_data`. */
async function fetchRowsByTable(supabase: Client, userId: string | undefined): Promise<AppDataRows> {
  const [
    expenses,
    workDays,
    investments,
    assets,
    workoutLogs,
    bodyMeasures,
    buySuggestions,
    priceHistory,
    userSettings,
    houseBills,
    housePurchases,
    houseReceipts,
    houseBoxes,
    houseSettings,
    linkedHouse,
  ] = await Promise.all([
    fetchList<ExpenseRow>(supabase, "expenses"),
    fetchList<WorkDayRow>(supabase, "work_days"),
    fetchList<InvestmentRow>(supabase, "investments"),
    fetchList<AssetRow>(supabase, "assets"),
    fetchList<WorkoutLogRow>(supabase, "workout_logs"),
    fetchList<BodyMeasuresRow>(supabase, "body_measures"),
    fetchList<BuySuggestionRow>(supabase, "buy_suggestions"),
    fetchPriceHistory(supabase),
    fetchSingle<SettingsRow>(supabase, "user_settings", SETTINGS_COLUMNS),
    fetchList<HouseBillRow>(supabase, "house_bills", userId),
    fetchList<HousePurchaseRow>(supabase, "house_purchases", userId),
    fetchList<HouseReceiptRow>(supabase, "house_receipts", userId),
    fetchList<HouseBoxRow>(supabase, "house_boxes", userId),
    fetchSingle<HouseSettingsRow>(supabase, "house_settings", HOUSE_SETTINGS_COLUMNS, userId),
    fetchLinkedHouse(supabase),
  ]);
  return {
    expenses,
    work_days: workDays,
    investments,
    assets,
    workout_logs: workoutLogs,
    body_measures: bodyMeasures,
    buy_suggestions: buySuggestions,
    price_history: priceHistory,
    user_settings: userSettings,
    house_bills: houseBills,
    house_purchases: housePurchases,
    house_receipts: houseReceipts,
    house_boxes: houseBoxes,
    house_settings: houseSettings,
    linked_house: linkedHouse,
  };
}

/**
 * Uma requisição só (`get_app_data`): uma ida ao banco, uma conferência do token e uma transação, em vez de 14
 * requisições paralelas, cada uma com a sua contagem. O retorno é um único `jsonb`, sem o limite de linhas por página.
 */
async function fetchRows(supabase: Client, userId: string | undefined): Promise<AppDataRows> {
  const { data, error } = await supabase.rpc("get_app_data");
  if (error?.code === FUNCTION_NOT_FOUND) return fetchRowsByTable(supabase, userId);
  if (error) throw error;
  if (typeof data !== "object" || data === null) throw new Error("get_app_data: resposta inesperada");
  // O formato de cada linha é conferido pelo zod em `rows.ts`.
  return data as AppDataRows;
}

export async function fetchAppData(): Promise<AppData> {
  const supabase = createClient();
  const { data: auth, error: authError } = await supabase.auth.getSession();
  if (!auth.session && !authError) window.location.replace("/login");

  const rows = await fetchRows(supabase, auth.session?.user.id);
  return {
    expenses: toExpenses(rows.expenses),
    income: toIncome(rows.user_settings, rows.work_days),
    portfolio: toPortfolio(rows.user_settings, rows.investments),
    assets: toAssets(rows.assets),
    workout: toWorkout(rows.workout_logs, rows.body_measures, rows.user_settings),
    suggestions: toSuggestions(rows.buy_suggestions),
    priceHistory: toPriceHistory(rows.price_history ?? null),
    house: toHouse(rows.house_settings, rows.house_bills, rows.house_purchases, rows.house_receipts, rows.house_boxes),
    linkedHouse: toLinkedHouse(rows.linked_house ?? null),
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

/** Vários gastos já existentes numa requisição só: ou todos mudam, ou nenhum. */
export async function updateExpenses(expenses: Expense[]): Promise<void> {
  assertSaved(await createClient().from("expenses").upsert(expenses.map(fromExpense)));
}

export async function upsertWorkDay(date: string, entry: DayEntry): Promise<void> {
  assertSaved(
    await createClient().from("work_days").upsert(fromDayEntry(date, entry), { onConflict: "user_id,day" })
  );
}

/** Um dia que já ganhou horas em outro aparelho fica como está: a folga não passa por cima. */
export async function insertTimeOff(dates: string[]): Promise<void> {
  const rows = dates.map((date) => fromDayEntry(date, { amount: 0 }));
  assertSaved(
    await createClient().from("work_days").upsert(rows, { onConflict: "user_id,day", ignoreDuplicates: true })
  );
}

/** Só apaga o que ainda é folga (zero e sem horas), pelo mesmo motivo. */
export async function deleteTimeOff(dates: string[]): Promise<void> {
  assertSaved(
    await createClient().from("work_days").delete().in("day", dates).eq("amount", 0).is("morning_minutes", null)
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

export async function savePayCycle(payCycle: PayCycleRules): Promise<void> {
  await upsertSettings({ pay_cycle: payCycle });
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

export async function saveWorkoutPlan(plan: WorkoutPlan): Promise<void> {
  await upsertSettings(fromWorkoutPlan(plan));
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

export async function upsertPrices(day: string, prices: DayPrices): Promise<void> {
  assertSaved(
    await createClient().from("price_history").upsert(fromDayPrices(day, prices), { onConflict: "user_id,day" })
  );
}

/**
 * De quem é a linha da casa: sem `houseId` o banco preenche com a própria conta; com ele, a linha vai para a conta da
 * casa ligada (a policy "linked account" só aceita esse id).
 */
const ownedBy = (houseId: string | null) => (houseId ? { user_id: houseId } : {});

/** Os ajustes, sem tocar em quem já pagou. */
export async function upsertHouseRules(rules: HouseRules, houseId: string | null): Promise<void> {
  assertSaved(
    await createClient()
      .from("house_settings")
      .upsert({ ...fromHouseRules(rules), ...ownedBy(houseId) }, { onConflict: "user_id" })
  );
}

export interface PaidChange {
  month: MonthKey;
  person: 0 | 1;
  isPaid: boolean;
}

/**
 * Muda só a marca de uma pessoa num mês, sobre o que há no banco (`supabase/add-house-writes.sql`). A linha inteira
 * (`settings`, já com a marca) só vai quando a casa ainda não tem ajustes guardados ou enquanto o banco não tem a função.
 */
export async function setHousePaid(
  { month, person, isPaid }: PaidChange,
  settings: HouseSettings,
  houseId: string | null
): Promise<void> {
  const supabase = createClient();
  const { data: isSaved, error } = await supabase.rpc("set_house_paid", {
    house_id: houseId,
    paid_month: month,
    person,
    is_paid: isPaid,
  });
  if (error && error.code !== FUNCTION_NOT_FOUND) throw error;
  if (!error && isSaved) return;
  assertSaved(
    await supabase
      .from("house_settings")
      .upsert({ ...fromHouseSettings(settings), ...ownedBy(houseId) }, { onConflict: "user_id" })
  );
}

export async function upsertHouseBill(bill: HouseBill, houseId: string | null): Promise<void> {
  assertSaved(await createClient().from("house_bills").upsert({ ...fromHouseBill(bill), ...ownedBy(houseId) }));
}

export async function deleteHouseBill(id: string): Promise<void> {
  assertSaved(await createClient().from("house_bills").delete().eq("id", id));
}

export async function upsertHousePurchase(purchase: HousePurchase, houseId: string | null): Promise<void> {
  assertSaved(
    await createClient().from("house_purchases").upsert({ ...fromHousePurchase(purchase), ...ownedBy(houseId) })
  );
}

export async function deleteHousePurchase(id: string): Promise<void> {
  assertSaved(await createClient().from("house_purchases").delete().eq("id", id));
}

export async function upsertHouseReceipt(receipt: HouseReceipt, houseId: string | null): Promise<void> {
  assertSaved(
    await createClient().from("house_receipts").upsert({ ...fromHouseReceipt(receipt), ...ownedBy(houseId) })
  );
}

export async function deleteHouseReceipt(id: string): Promise<void> {
  assertSaved(await createClient().from("house_receipts").delete().eq("id", id));
}

export async function insertHouseBox(box: HouseBox, houseId: string | null): Promise<void> {
  assertSaved(await createClient().from("house_boxes").insert({ ...fromHouseBox(box), ...ownedBy(houseId) }));
}

const BOX_NOT_FOUND = "Caixinha não encontrada no banco";

/** Os dados da caixinha, sem tocar nos depósitos. */
export async function updateHouseBox(id: string, details: HouseBoxDetails): Promise<void> {
  const { data, error } = await createClient()
    .from("house_boxes")
    .update(fromHouseBoxDetails(details))
    .eq("id", id)
    .select("id");
  if (error) throw error;
  // Sem linha alterada não há erro na API: a caixinha foi excluída em outro aparelho.
  if (data.length === 0) throw new Error(BOX_NOT_FOUND);
}

/**
 * Acrescenta um depósito aos que há no banco (`supabase/add-house-writes.sql`). Enquanto o banco não tem a função, a
 * lista inteira (`box`, já com o depósito) vai no lugar da que havia.
 */
export async function addHouseBoxEntry(box: HouseBox, entry: BoxEntry): Promise<void> {
  const supabase = createClient();
  const { data: isSaved, error } = await supabase.rpc("add_house_box_entry", {
    box_id: box.id,
    entry_id: entry.id,
    entry_month: entry.month,
    entry_date: entry.date,
    entry_amount: entry.amount,
  });
  if (error?.code === FUNCTION_NOT_FOUND) {
    assertSaved(await supabase.from("house_boxes").update({ entries: box.entries }).eq("id", box.id));
    return;
  }
  if (error) throw error;
  if (!isSaved) throw new Error(BOX_NOT_FOUND);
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
