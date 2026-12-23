/** A casa mês a mês: quanto custou, o que mudou, o ritmo do cartão e cada categoria. Tudo calculado. */
import { addDaysToDate, daysBetweenDates, shiftMonth } from "@/lib/month";
import { round2 } from "@/lib/utils";
import type { House, PurchaseCategory } from "@/types/house";
import type { MonthKey } from "@/types/month";

import {
  getCategoryTotals,
  getHouseMonth,
  getInvoiceCycle,
  getInvoiceItems,
  type BillLine,
  type HouseMonth,
} from "./house-summary.service";

/** O ritmo compara o mês na tela com os dois anteriores. */
const PACE_MONTHS = 3;
/** Antes disso, uma compra grande sozinha faria a projeção do mês disparar. */
const PROJECTION_MIN_DAYS = 7;
const DAYS_PER_WEEK = 7;
/** O dia a dia do cartão: as parcelas são compras antigas e não mudam o ritmo. */
const DAILY_CATEGORIES: readonly PurchaseCategory[] = ["market", "meat", "fuel"];

export interface MonthSnapshot {
  month: MonthKey;
  summary: HouseMonth;
  categories: Record<PurchaseCategory, number>;
  /** As partes do total: fatura, contas simples (e caixinhas) e contas com itens. */
  invoice: number;
  bills: number;
  grouped: number;
}

function toSnapshot(house: House, month: MonthKey): MonthSnapshot {
  const summary = getHouseMonth(house, month);
  const totals = getCategoryTotals(getInvoiceItems(house.purchases, month));
  const grouped = round2(
    summary.expenses.filter((line) => line.children.length > 0).reduce((total, line) => total + (line.value ?? 0), 0)
  );
  return {
    month,
    summary,
    categories: {
      market: totals.market.total,
      meat: totals.meat.total,
      fuel: totals.fuel.total,
      installment: totals.installment.total,
      other: totals.other.total,
    },
    invoice: summary.invoice,
    bills: round2(summary.total - summary.invoice - grouped),
    grouped,
  };
}

/** Os últimos `count` meses até `month`, só os que têm alguma conta ou compra, do mais antigo ao mais novo. */
export function getHistory(house: House, month: MonthKey, count: number): MonthSnapshot[] {
  return Array.from({ length: count }, (_, index) => toSnapshot(house, shiftMonth(month, index - count + 1))).filter(
    (snapshot) => snapshot.summary.total > 0
  );
}

export interface Change {
  id: string;
  name: string;
  delta: number;
}

/** Uma conta sem valor em um dos dois meses (a que ainda não chegou): não há o que comparar. */
export interface MissingBill {
  id: string;
  name: string;
  /** O mês em que falta o valor. */
  month: MonthKey;
}

export interface Comparison {
  /** Do maior aumento à maior queda. */
  changes: Change[];
  /** A soma das mudanças: a diferença entre os meses só com o que dá para comparar. */
  difference: number;
  missing: MissingBill[];
}

/** As contas que se digitam, com o valor do mês: a simples ou, na conta com itens, cada item. */
function getTypedBills({ summary }: MonthSnapshot): Map<string, { name: string; value: number | null }> {
  const typed = summary.expenses.flatMap((line): Pick<BillLine, "bill" | "value">[] =>
    line.children.length > 0 ? line.children : [line]
  );
  return new Map(typed.map(({ bill, value }) => [bill.id, { name: bill.name, value }]));
}

/** As contas que existem nos dois meses mas só têm valor em um deles. Uma conta nova ou encerrada não entra aqui. */
function findMissingBills(previous: MonthSnapshot, current: MonthSnapshot): MissingBill[] {
  const before = getTypedBills(previous);
  return [...getTypedBills(current)].flatMap(([id, now]) => {
    const old = before.get(id);
    if (!old || (old.value === null) === (now.value === null)) return [];
    return [{ id, name: now.name, month: now.value === null ? current.month : previous.month }];
  });
}

/**
 * O que subiu e o que caiu de um mês para o outro. A conta que ainda não chegou fica de fora dos dois lados: contada
 * como zero, ela pareceria economia.
 */
export function getChanges(
  previous: MonthSnapshot,
  current: MonthSnapshot,
  names: Record<PurchaseCategory, string>
): Comparison {
  const missing = findMissingBills(previous, current);
  const missingIds = new Set(missing.map((bill) => bill.id));
  const toValues = (snapshot: MonthSnapshot) => {
    const values = new Map<string, { name: string; value: number }>();
    for (const [key, value] of Object.entries(snapshot.categories)) {
      values.set(key, { name: names[key as PurchaseCategory], value });
    }
    for (const { bill, value, children } of snapshot.summary.expenses) {
      if (missingIds.has(bill.id)) continue;
      const comparable = children.filter((child) => !missingIds.has(child.bill.id));
      const total = children.length > 0 ? comparable.reduce((sum, child) => sum + (child.value ?? 0), 0) : (value ?? 0);
      values.set(bill.id, { name: bill.name, value: total });
    }
    values.set("boxes", { name: "Caixinhas", value: snapshot.summary.saved });
    return values;
  };
  const before = toValues(previous);
  const after = toValues(current);

  const changes = [...new Set([...before.keys(), ...after.keys()])]
    .map((id) => {
      const old = before.get(id);
      const now = after.get(id);
      return {
        id,
        name: now?.name ?? old?.name ?? "",
        delta: round2((now?.value ?? 0) - (old?.value ?? 0)),
        isEmpty: !old?.value && !now?.value,
      };
    })
    .filter((change) => !change.isEmpty)
    .map(({ id, name, delta }) => ({ id, name, delta }))
    .sort((a, b) => b.delta - a.delta);

  return { changes, difference: round2(changes.reduce((sum, change) => sum + change.delta, 0)), missing };
}

export interface PaceLine {
  month: MonthKey;
  /** O acumulado ao fim de cada dia da fatura; o mês em aberto para em hoje. */
  points: number[];
}

export interface Pace {
  lines: PaceLine[];
  /** Quantos dias a fatura do mês na tela tem, e quantos já passaram. */
  days: number;
  elapsed: number;
  goal: number;
  spent: number;
  /** O gasto do mês anterior até o mesmo dia; `null` sem mês anterior. */
  previousAtSameDay: number | null;
  /** Onde a fatura fecha no ritmo atual, e quanto dá para gastar por semana até a meta. */
  projected: number;
  perWeekLeft: number | null;
  /** Fatura aberta há dias suficientes para a projeção dizer alguma coisa. */
  canProject: boolean;
  /** O gasto médio por semana até agora, e quanto a meta daria por semana. */
  averagePerWeek: number;
  goalPerWeek: number;
}

function getCumulative(house: House, month: MonthKey, until: string): number[] {
  const { start, end } = getInvoiceCycle(month);
  const last = until < end ? until : end;
  const points: number[] = [];
  let total = 0;
  for (let day = start; day <= last; day = addDaysToDate(day, 1)) {
    for (const purchase of house.purchases) {
      if (purchase.date === day && DAILY_CATEGORIES.includes(purchase.category)) total = round2(total + purchase.amount);
    }
    points.push(total);
  }
  return points;
}

export function getPace(house: House, month: MonthKey, today: string): Pace {
  const { start, end } = getInvoiceCycle(month);
  const days = daysBetweenDates(start, end) + 1;
  const lines = Array.from({ length: PACE_MONTHS }, (_, index) => shiftMonth(month, -index))
    .map((item) => ({ month: item, points: getCumulative(house, item, today) }))
    .filter((line, index) => index === 0 || (line.points.at(-1) ?? 0) > 0);

  const current = lines[0]?.points ?? [];
  const previous = lines.find((line) => line.month === shiftMonth(month, -1));
  const elapsed = current.length;
  const spent = current.at(-1) ?? 0;
  const goals = house.settings.goals;
  const goal = round2(goals.market + goals.meat + goals.fuel);
  const left = days - elapsed;

  return {
    lines,
    days,
    elapsed,
    goal,
    spent,
    previousAtSameDay:
      previous && elapsed > 0 ? (previous.points[Math.min(elapsed, previous.points.length) - 1] ?? null) : null,
    projected: elapsed > 0 ? round2((spent / elapsed) * days) : 0,
    // Com menos de uma semana pela frente, cabe o que sobrou, e não uma semana inteira no mesmo ritmo.
    perWeekLeft: left > 0 && goal > spent ? round2((goal - spent) / Math.max(1, left / DAYS_PER_WEEK)) : null,
    canProject: elapsed >= PROJECTION_MIN_DAYS && left > 0,
    // Na primeira semana a média é o próprio gasto: dividir por menos de uma semana a inflaria.
    averagePerWeek: elapsed > 0 ? round2(spent / Math.max(1, elapsed / DAYS_PER_WEEK)) : 0,
    goalPerWeek: round2(goal / (days / DAYS_PER_WEEK)),
  };
}

/** O valor de uma linha num mês: `"pending"` é a conta que não chegou, `null` é a que não existia. */
export type TableCell = number | "pending" | null;

export interface TableRow {
  id: string;
  name: string;
  /** Um valor por mês, na ordem de `history`. */
  cells: TableCell[];
  /** O segundo mês menos o primeiro; `null` quando um dos dois não tem valor para comparar. */
  difference: number | null;
}

export interface ComparisonTable {
  rows: TableRow[];
  totals: number[];
  shares: number[];
  /** `null` com um mês só. */
  totalDifference: number | null;
  shareDifference: number | null;
  /** As contas que faltam num dos dois meses comparados. */
  missing: MissingBill[];
}

/** As contas sem itens que repetem o mesmo valor: juntas numa linha só. */
const FIXED_ROW_ID = "fixed";
const CATEGORY_ROWS: readonly PurchaseCategory[] = ["market", "fuel", "meat", "installment", "other"];

function getSimpleLines(snapshot: MonthSnapshot): BillLine[] {
  return snapshot.summary.expenses.filter((line) => line.children.length === 0);
}

/** As contas de um tipo que aparecem em algum dos meses, na ordem em que surgem, sem repetir. */
function collectBills(history: MonthSnapshot[], matches: (line: BillLine) => boolean): BillLine["bill"][] {
  const bills = new Map<string, BillLine["bill"]>();
  for (const snapshot of history) {
    for (const line of snapshot.summary.expenses) if (matches(line)) bills.set(line.bill.id, line.bill);
  }
  return [...bills.values()];
}

/**
 * "Mês a mês": cada categoria do cartão, cada conta que muda, as fixas juntas e cada conta com itens, com o valor de
 * cada mês. A diferença compara os dois primeiros meses (os fechados, quando há três); com dois meses, o anterior
 * contra o da tela. Espera `history` do mais antigo ao mais novo.
 */
export function getComparisonTable(history: MonthSnapshot[], names: Record<PurchaseCategory, string>): ComparisonTable {
  const [first, second] = history;
  const comparison = first && second ? getChanges(first, second, names) : null;
  const deltas = new Map(comparison?.changes.map((change) => [change.id, change.delta]) ?? []);
  const missing = comparison?.missing ?? [];
  const missingIds = new Set(missing.map((bill) => bill.id));
  const difference = (ids: string[]) => {
    if (!comparison) return null;
    return round2(ids.reduce((sum, id) => sum + (deltas.get(id) ?? 0), 0));
  };
  const row = (id: string, name: string, cells: TableCell[], ids = [id]): TableRow => ({
    id,
    name,
    cells,
    difference: missingIds.has(id) ? null : difference(ids),
  });
  const cellOf = (snapshot: MonthSnapshot, id: string): TableCell => {
    const line = snapshot.summary.expenses.find((item) => item.bill.id === id);
    return line ? (line.value ?? "pending") : null;
  };
  const hasValue = (cells: TableCell[]) => cells.some((cell) => cell === "pending" || Boolean(cell));

  const categories = CATEGORY_ROWS.map((key) =>
    row(key, names[key], history.map((snapshot) => snapshot.categories[key]))
  );
  const variable = collectBills(history, (line) => line.children.length === 0 && line.bill.isVariable).map((bill) =>
    row(bill.id, bill.name, history.map((snapshot) => cellOf(snapshot, bill.id)))
  );
  const fixedIds = collectBills(history, (line) => line.children.length === 0 && !line.bill.isVariable).map(
    (bill) => bill.id
  );
  const fixed = row(
    FIXED_ROW_ID,
    variable.length > 0 ? "Outras contas fixas" : "Contas fixas",
    history.map((snapshot) =>
      round2(
        getSimpleLines(snapshot)
          .filter((line) => !line.bill.isVariable)
          .reduce((sum, line) => sum + (line.value ?? 0), 0)
      )
    ),
    fixedIds
  );
  const grouped = collectBills(history, (line) => line.children.length > 0).map((bill) =>
    row(bill.id, bill.name, history.map((snapshot) => cellOf(snapshot, bill.id)))
  );
  const boxes = row("boxes", "Caixinhas", history.map((snapshot) => snapshot.summary.saved));

  const totals = history.map((snapshot) => snapshot.summary.total);
  const shares = history.map((snapshot) => snapshot.summary.share);
  const between = (values: number[]) => {
    const [before, after] = values;
    return before === undefined || after === undefined ? null : round2(after - before);
  };

  return {
    rows: [...categories, ...variable, fixed, ...grouped, boxes].filter((item) => hasValue(item.cells)),
    totals,
    shares,
    totalDifference: between(totals),
    shareDifference: between(shares),
    missing,
  };
}
