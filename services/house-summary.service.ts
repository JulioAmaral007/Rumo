/** As contas da casa em cada mês: fatura do cartão, semanas, divisão entre as duas pessoas e caixinhas. Tudo calculado. */
import { addDaysToDate, daysBetweenDates, daysInMonth, monthsBetween, shiftMonth, dateInMonth, weekdayOfDate } from "@/lib/month";
import { splitCardNote } from "@/lib/house-card";
import { round2 } from "@/lib/utils";
import type { House, HouseBill, HouseBox, HousePurchase, HouseSettings, PurchaseCategory } from "@/types/house";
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

/** A meta do mês da categoria; `null` nas que não têm (parcelas e outros). */
export function getCategoryGoal(goals: HouseSettings["goals"], category: PurchaseCategory): number | null {
  return category === "installment" || category === "other" ? null : goals[category];
}

export interface CategoryStatus {
  category: PurchaseCategory;
  spent: number;
  goal: number | null;
  /** O quanto passou da meta (zero quando coube ou não há meta). */
  over: number;
}

/** Na ordem em que as ruas do mapa são desenhadas. */
const STREET_CATEGORIES: readonly PurchaseCategory[] = ["market", "fuel", "meat", "installment", "other"];

/** Cada categoria do cartão contra a sua meta: as ruas do mapa da casa. */
export function getCategoryStatuses(
  totals: Record<PurchaseCategory, CategoryTotal>,
  goals: HouseSettings["goals"]
): CategoryStatus[] {
  return STREET_CATEGORIES.map((category) => {
    const spent = totals[category].total;
    const goal = getCategoryGoal(goals, category);
    return { category, spent, goal, over: goal === null ? 0 : Math.max(0, round2(spent - goal)) };
  });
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
  /** A parte da meta do mês se ela fosse dividida igualmente entre todas as semanas. */
  equal: number;
  /** A parte desta semana: o que resta da meta dividido igualmente entre ela e as que faltam. */
  share: number;
  /** O limite da semana: a parte, ou o que foi gasto quando passou dela (o limite sobe para o gasto caber). */
  limit: number;
  /** O quanto do gasto desta semana passou da meta do mês toda (só então algo "passou do limite"). */
  over: number;
}

/** A meta de comida do mês: mercado + carne. Sem metas, o limite semanal das configurações vezes as semanas. */
export function getMonthlyFoodBudget(
  goals: { market: number; meat: number },
  weekCount: number,
  fallbackWeekly: number
): number {
  const goalTotal = round2(goals.market + goals.meat);
  return goalTotal > 0 ? goalTotal : round2(fallbackWeekly * weekCount);
}

/**
 * O limite de cada semana, na ordem: a semana fica com sua parte do que resta da meta (resto ÷ semanas que faltam);
 * se gastou mais que isso, o limite sobe até o gasto e o que sobra da meta se divide entre as semanas seguintes.
 * Gastar menos que a parte não devolve nada às seguintes. Os centavos da divisão ficam na última semana, e
 * se a meta do mês acabar antes, as semanas que faltam ficam com limite 0. Só o que passa da meta do mês
 * inteira conta como estouro (`over`).
 */
export function getWeekLimits(weeks: HouseWeek[], monthlyBudget: number): WeekLimit[] {
  const equal = weeks.length > 0 ? Math.floor((monthlyBudget / weeks.length) * 100) / 100 : 0;
  let remaining = monthlyBudget;
  let cumulative = 0;
  let overBefore = 0;
  return weeks.map((week, index) => {
    const left = weeks.length - index;
    const available = Math.max(0, remaining);
    const share = left === 1 ? round2(available) : Math.floor((available / left) * 100) / 100;
    const limit = Math.max(share, week.spent);
    remaining = round2(remaining - limit);
    cumulative = round2(cumulative + week.spent);
    const overNow = Math.max(0, round2(cumulative - monthlyBudget));
    const over = round2(overNow - overBefore);
    overBefore = overNow;
    return { equal, share, limit, over };
  });
}

export interface FoodWeekStatus {
  number: number;
  /** A parte da meta que cabia à semana. */
  share: number;
  spent: number;
  /** Quanto ainda cabe na parte (zero quando passou). */
  left: number;
  /** Quanto o gasto passou da parte (zero quando coube), contando o que passou da meta do mês. */
  passed: number;
  /** A parte de `passed` que veio das semanas seguintes (elas ficam menores). Não é estouro. */
  borrowed: number;
  /** A parte de `passed` que passou da meta do mês inteira: só isso é estouro. */
  over: number;
}

export interface FoodMonthStatus {
  budget: number;
  spent: number;
  /** O que falta gastar para chegar na meta do mês (zero quando passou). */
  left: number;
  /** O quanto o mês passou da meta. */
  over: number;
  /** A semana de hoje, se a fatura está aberta. */
  current: FoodWeekStatus | null;
  /** Cada semana, na ordem de `weeks`. */
  weeks: FoodWeekStatus[];
  /** A parte de cada semana se a meta fosse dividida igualmente (antes de qualquer semana passar da sua). */
  equal: number;
}

/** Cada semana contra a sua parte da meta: quanto cabe ainda, quanto veio das seguintes e quanto estourou o mês. */
function getFoodWeekStatus(week: HouseWeek, limit: WeekLimit): FoodWeekStatus {
  const passed = Math.max(0, round2(week.spent - limit.share));
  const over = Math.min(passed, limit.over);
  return {
    number: week.number,
    share: limit.share,
    spent: week.spent,
    left: Math.max(0, round2(limit.share - week.spent)),
    passed,
    borrowed: round2(passed - over),
    over,
  };
}

/** O resumo do card "Comida da semana": o mês contra a meta e a semana de hoje contra a sua parte. */
export function getFoodMonthStatus(weeks: HouseWeek[], limits: WeekLimit[], budget: number): FoodMonthStatus {
  const spent = round2(weeks.reduce((total, week) => total + week.spent, 0));
  const statuses = weeks.map((week, index) =>
    getFoodWeekStatus(week, limits[index] ?? { equal: 0, share: 0, limit: 0, over: 0 })
  );
  const currentIndex = weeks.findIndex((week) => week.status === "current");
  return {
    budget,
    spent,
    left: Math.max(0, round2(budget - spent)),
    over: Math.max(0, round2(spent - budget)),
    current: statuses[currentIndex] ?? null,
    weeks: statuses,
    equal: limits[0]?.equal ?? 0,
  };
}

export interface BoxView {
  box: HouseBox;
  balance: number;
  /** Meses da conta coberta que o saldo paga; `null` sem conta escolhida ou sem valor. */
  coveredMonths: number | null;
  coveredName: string | null;
  /** Quanto a conta coberta vale no mês; `null` sem conta escolhida ou sem valor. */
  coveredValue: number | null;
}

export function getBoxes(house: House, month: MonthKey): BoxView[] {
  // As linhas do mês já trazem a conta com itens valendo a soma deles.
  const lines = toBillLines(house.bills, month);
  return [...house.boxes]
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .map((box) => {
      const balance = round2(
        box.entries
          .filter((entry) => entry.month <= month)
          .reduce((total, entry) => total + entry.amount, box.openingBalance)
      );
      const bill = house.bills.find((item) => item.id === box.coversBillId);
      const line = lines.find((item) => item.bill.id === box.coversBillId);
      // Um item de outra conta não tem linha própria: vale o valor dele.
      const value = line ? line.value : bill ? getBillValue(bill, month) : null;
      return {
        box,
        balance,
        coveredMonths: value ? balance / value : null,
        coveredName: bill?.name ?? null,
        coveredValue: value || null,
      };
    });
}
