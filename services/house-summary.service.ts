/** As contas da casa em cada mês: fatura do cartão, semanas, divisão entre as duas pessoas e caixinhas. Tudo calculado. */
import { addDaysToDate, daysBetweenDates, daysInMonth, monthsBetween, shiftMonth, dateInMonth, weekdayOfDate } from "@/lib/month";
import { splitCardNote } from "@/lib/house-card";
import { round2 } from "@/lib/utils";
import type { House, HouseBill, HouseBox, HousePurchase, PurchaseCategory } from "@/types/house";
import type { MonthKey } from "@/types/month";

import { amountInMonth } from "./schedule.service";

/**
 * Até novembro/2026 o cartão da casa fechava no dia 26 (a fatura ia de 27 do mês anterior a 26 dele). A partir de
 * dezembro/2026 fecha no último dia do mês: dezembro é a transição (27/11 a 31/12, sem tirar de dezembro as compras de
 * 27 a 30/11 já lançadas) e, de janeiro/2027 em diante, cada fatura começa no dia 1.
 */
const OLD_CLOSING_DAY = 26;
const LAST_OLD_INVOICE: MonthKey = "2026-11";

/** O último dia da fatura do mês. */
function getClosingDate(month: MonthKey): string {
  return dateInMonth(month, month <= LAST_OLD_INVOICE ? OLD_CLOSING_DAY : daysInMonth(month));
}
const SATURDAY = 6;
/** Sobra de semana menor que isto se junta à vizinha, em vez de virar uma "semana" de dois dias. */
const MIN_WEEK_DAYS = 4;
/** As compras que contam no limite semanal de comida. */
const WEEKLY_CATEGORIES: readonly PurchaseCategory[] = ["market", "meat"];

/** A fatura começa no dia seguinte ao fechamento da anterior e vai até o seu. */
export function getInvoiceCycle(month: MonthKey): { start: string; end: string } {
  return { start: addDaysToDate(getClosingDate(shiftMonth(month, -1)), 1), end: getClosingDate(month) };
}

/** Em que fatura cai uma compra: a do mês da data, ou a seguinte se o mês já tinha fechado (só antes de dezembro/2026). */
export function getInvoiceMonth(date: string): MonthKey {
  const month = date.slice(0, 7);
  return date > getClosingDate(month) ? shiftMonth(month, 1) : month;
}

export interface InvoiceItem {
  purchase: HousePurchase;
  /** Qual parcela cai nesta fatura (1 numa compra à vista). */
  number: number;
  isChecked: boolean;
}

/** O que entra na fatura do mês, do mais recente para o mais antigo. */
export function getInvoiceItems(purchases: HousePurchase[], month: MonthKey): InvoiceItem[] {
  return purchases
    .flatMap((purchase) => {
      const index = monthsBetween(getInvoiceMonth(purchase.date), month);
      if (index < 0 || index >= purchase.installments) return [];
      return [{ purchase, number: index + 1, isChecked: purchase.checkedMonths.includes(month) }];
    })
    .sort(
      (a, b) =>
        b.purchase.date.localeCompare(a.purchase.date) || b.purchase.createdAt.localeCompare(a.purchase.createdAt)
    );
}

export interface CategoryTotal {
  category: PurchaseCategory;
  total: number;
  count: number;
}

export interface CardTotals {
  /** Pela posição da pessoa: o que já foi conferido no cartão dela nesta fatura. */
  byCard: [number, number];
  /** O que ainda não foi conferido: não se sabe em qual cartão caiu. */
  unchecked: number;
  uncheckedCount: number;
}

/**
 * Quanto da fatura caiu em cada um dos dois cartões, pela cor do check (a marca vai na descrição, `lib/house-card.ts`).
 * Conferida sem marca é do cartão verde, da segunda pessoa, como o check a desenha.
 */
export function getCardTotals(items: InvoiceItem[]): CardTotals {
  const byCard: [number, number] = [0, 0];
  let unchecked = 0;
  let uncheckedCount = 0;

  for (const { purchase, isChecked } of items) {
    if (!isChecked) {
      unchecked = round2(unchecked + purchase.amount);
      uncheckedCount += 1;
      continue;
    }
    const card = splitCardNote(purchase.note).card ?? 1;
    byCard[card] = round2(byCard[card] + purchase.amount);
  }

  return { byCard, unchecked, uncheckedCount };
}

export function getCategoryTotals(items: InvoiceItem[]): Record<PurchaseCategory, CategoryTotal> {
  const totals: Record<PurchaseCategory, CategoryTotal> = {
    market: { category: "market", total: 0, count: 0 },
    meat: { category: "meat", total: 0, count: 0 },
    fuel: { category: "fuel", total: 0, count: 0 },
    installment: { category: "installment", total: 0, count: 0 },
    other: { category: "other", total: 0, count: 0 },
  };
  for (const { purchase } of items) {
    const entry = totals[purchase.category];
    entry.total = round2(entry.total + purchase.amount);
    entry.count += 1;
  }
  return totals;
}

export function sumItems(items: InvoiceItem[]): number {
  return round2(items.reduce((total, { purchase }) => total + purchase.amount, 0));
}

/** Quanto a conta vale no mês; `null` quando ainda não há valor (conta que não chegou). */
export function getBillValue(bill: HouseBill, month: MonthKey): number | null {
  if (month < bill.startMonth || (bill.endMonth !== null && month > bill.endMonth)) return null;
  if (bill.isVariable) return bill.overrides[month] ?? null;
  return amountInMonth(bill, month);
}

export function isBillActive(bill: HouseBill, month: MonthKey): boolean {
  return month >= bill.startMonth && (bill.endMonth === null || month <= bill.endMonth);
}

export interface BillLine {
  bill: HouseBill;
  value: number | null;
  children: { bill: HouseBill; value: number | null }[];
}

function toBillLines(bills: HouseBill[], month: MonthKey): BillLine[] {
  const active = bills
    .filter((bill) => isBillActive(bill, month))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  return active
    .filter((bill) => bill.parentId === null)
    .map((bill) => {
      const children = active
        .filter((child) => child.parentId === bill.id)
        .map((child) => ({ bill: child, value: getBillValue(child, month) }));
      const value =
        children.length > 0
          ? round2(children.reduce((total, child) => total + (child.value ?? 0), 0))
          : getBillValue(bill, month);
      return { bill, value, children };
    });
}

/** O que foi guardado nas caixinhas no mês (retiradas não abatem). */
export function getSavedInMonth(boxes: HouseBox[], month: MonthKey): number {
  return round2(
    boxes
      .flatMap((box) => box.entries)
      .filter((entry) => entry.month === month && entry.amount > 0)
      .reduce((total, entry) => total + entry.amount, 0)
  );
}

export interface HouseMonth {
  expenses: BillLine[];
  incomes: BillLine[];
  /** A fatura do cartão da casa e o guardado nas caixinhas entram sozinhos nas contas. */
  invoice: number;
  saved: number;
  total: number;
  incomeTotal: number;
  /** O que se divide entre as duas pessoas. */
  net: number;
  share: number;
}

export function getHouseMonth(house: House, month: MonthKey): HouseMonth {
  const expenses = toBillLines(
    house.bills.filter((bill) => bill.flow === "expense"),
    month
  );
  const incomes = toBillLines(
    house.bills.filter((bill) => bill.flow === "income"),
    month
  );
  const invoice = sumItems(getInvoiceItems(house.purchases, month));
  const saved = getSavedInMonth(house.boxes, month);
  const sum = (lines: BillLine[]) => lines.reduce((total, line) => total + (line.value ?? 0), 0);
  const total = round2(sum(expenses) + invoice + saved);
  const incomeTotal = round2(sum(incomes));
  const net = round2(Math.max(total - incomeTotal, 0));

  return { expenses, incomes, invoice, saved, total, incomeTotal, net, share: round2(net / 2) };
}

export interface HouseWeek {
  number: number;
  start: string;
  end: string;
  spent: number;
  status: "past" | "current" | "future";
}

/** As semanas (domingo a sábado) da fatura do mês, com o que se gastou em mercado e carne em cada uma. */
export function getWeeks(purchases: HousePurchase[], month: MonthKey, today: string): HouseWeek[] {
  const { start, end } = getInvoiceCycle(month);
  const ranges: { start: string; end: string }[] = [];
  let from = start;
  while (from <= end) {
    const saturday = addDaysToDate(from, SATURDAY - weekdayOfDate(from));
    const to = saturday > end ? end : saturday;
    ranges.push({ start: from, end: to });
    from = addDaysToDate(to, 1);
  }

  const length = (range: { start: string; end: string }) => daysBetweenDates(range.start, range.end) + 1;
  const [first, second] = ranges;
  if (first && second && length(first) < MIN_WEEK_DAYS) ranges.splice(0, 2, { start: first.start, end: second.end });
  const last = ranges.at(-1);
  const beforeLast = ranges.at(-2);
  if (last && beforeLast && length(last) < MIN_WEEK_DAYS) {
    ranges.splice(-2, 2, { start: beforeLast.start, end: last.end });
  }

  return ranges.map((range, index) => ({
    number: index + 1,
    ...range,
    // Pela data da compra: parcela não é compra da semana.
    spent: round2(
      purchases
        .filter(
          (purchase) =>
            WEEKLY_CATEGORIES.includes(purchase.category) && purchase.date >= range.start && purchase.date <= range.end
        )
        .reduce((total, purchase) => total + purchase.amount, 0)
    ),
    status: today < range.start ? "future" : today > range.end ? "past" : "current",
  }));
}

export interface WeekLimit {
  /** A parte da meta do mês que cabe a esta semana, antes de qualquer desconto. */
  base: number;
  /** O limite da semana depois de descontar o que as anteriores passaram. */
  limit: number;
  /** Quanto foi descontado de `base` por causa do excesso das semanas anteriores. */
  carried: number;
}

/**
 * A meta de comida do mês (mercado + carne) dividida igualmente nas semanas da fatura. Sem metas, cada semana
 * vale o limite semanal das configurações. Os centavos que sobram da divisão vão para a última semana.
 */
export function getWeekBudgets(
  goals: { market: number; meat: number },
  weekCount: number,
  fallbackWeekly: number
): number[] {
  if (weekCount <= 0) return [];
  const goalTotal = round2(goals.market + goals.meat);
  const total = goalTotal > 0 ? goalTotal : round2(fallbackWeekly * weekCount);
  const each = Math.floor((total / weekCount) * 100) / 100;
  return Array.from({ length: weekCount }, (_, index) =>
    index === weekCount - 1 ? round2(total - each * (weekCount - 1)) : each
  );
}

/**
 * O limite de cada semana: o que uma semana passa do seu limite é descontado da seguinte, automaticamente.
 * Uma semana que gasta menos que o limite ajustado zera a dívida (não vira crédito). O excesso da última
 * semana não tem para onde ir. Semanas futuras entram com gasto real (normalmente zero), então só perdem limite.
 */
export function getWeekLimits(weeks: HouseWeek[], budgets: number[]): WeekLimit[] {
  let debt = 0;
  return weeks.map((week, index) => {
    const base = budgets[index] ?? 0;
    const carried = Math.min(round2(debt), base);
    // Dívida que o limite zerado não cobriu continua para a semana seguinte.
    debt = Math.max(0, round2(debt + week.spent - base));
    return { base, limit: round2(base - carried), carried };
  });
}

export interface BoxView {
  box: HouseBox;
  balance: number;
  /** Meses da conta coberta que o saldo paga; `null` sem conta escolhida ou sem valor. */
  coveredMonths: number | null;
  coveredName: string | null;
}

export function getBoxes(house: House, month: MonthKey): BoxView[] {
  return [...house.boxes]
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .map((box) => {
      const balance = round2(
        box.entries
          .filter((entry) => entry.month <= month)
          .reduce((total, entry) => total + entry.amount, box.openingBalance)
      );
      const bill = house.bills.find((item) => item.id === box.coversBillId);
      const value = bill ? getBillValue(bill, month) : null;
      return {
        box,
        balance,
        coveredMonths: value ? balance / value : null,
        coveredName: bill?.name ?? null,
      };
    });
}
