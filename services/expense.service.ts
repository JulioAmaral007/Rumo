import { monthsBetween, shiftMonth } from "@/lib/month";
import { round2 } from "@/lib/utils";
import * as expenseRepository from "@/repositories/expense.repository";
import type { ExpenseEditInput, NewExpenseInput } from "@/schemas/expense.schema";
import type {
  Expense,
  FixedExpense,
  ForecastMonth,
  InstallmentExpense,
  MonthSummary,
  Occurrence,
} from "@/types/expense";
import type { MonthKey } from "@/types/month";

import { amountInMonth, changeAmount } from "./schedule.service";

// ---------------------------------------------------------------------------------------------------------------
// Cálculos (funções puras)

/** Mês da última parcela prevista na compra, sem considerar encerramento antecipado. */
function finalInstallmentMonth(expense: InstallmentExpense): MonthKey {
  return shiftMonth(expense.startMonth, expense.installments - 1);
}

/** Último mês em que o gasto conta; `null` = se repete sem data para acabar. */
export function getLastMonth(expense: Expense): MonthKey | null {
  if (expense.kind === "fixed") return expense.endMonth;
  if (expense.kind === "single") return expense.startMonth;

  const final = finalInstallmentMonth(expense);
  return expense.endMonth !== null && expense.endMonth < final ? expense.endMonth : final;
}

function fixedAmountInMonth(expense: FixedExpense, month: MonthKey): number {
  return amountInMonth(expense, month) ?? 0;
}

function getOccurrence(expense: Expense, month: MonthKey): Occurrence | null {
  const lastMonth = getLastMonth(expense);
  if (expense.deletedAt || month < expense.startMonth || (lastMonth !== null && month > lastMonth)) return null;

  return {
    expense,
    month,
    amount: expense.kind === "fixed" ? fixedAmountInMonth(expense, month) : expense.amount,
    paid: expense.paidMonths.includes(month),
    installmentNumber: expense.kind === "installment" ? monthsBetween(expense.startMonth, month) + 1 : null,
  };
}

function sumAmounts(occurrences: Occurrence[]): number {
  return round2(occurrences.reduce((sum, occurrence) => sum + occurrence.amount, 0));
}

/** As parcelas que seguem depois do mês: a que está na última não custa mais nada no mês seguinte. */
export function getContinuingInstallments(summary: MonthSummary): Occurrence[] {
  return summary.installments.filter(({ expense }) => {
    const lastMonth = getLastMonth(expense);
    return lastMonth === null || lastMonth > summary.month;
  });
}

/** Parcelas que faltam depois desta (a própria não conta). */
function remainingAfter(occurrence: Occurrence): number {
  const { expense, installmentNumber } = occurrence;
  if (expense.kind !== "installment" || installmentNumber === null) return 0;
  return expense.installments - installmentNumber;
}

/** Ordem pelo valor da conta: do mais caro ao mais barato ou o contrário. */
export type AmountOrder = "desc" | "asc";

export function sortByAmount(occurrences: Occurrence[], order: AmountOrder): Occurrence[] {
  const direction = order === "desc" ? -1 : 1;
  return [...occurrences].sort((a, b) => direction * (a.amount - b.amount));
}

export function summarizeMonth(expenses: Expense[], month: MonthKey): MonthSummary {
  const occurrences = expenses.flatMap((expense) => getOccurrence(expense, month) ?? []);
  const fixed = occurrences.filter((occurrence) => occurrence.expense.kind === "fixed");
  // Quem acaba primeiro vem em cima.
  const installments = occurrences
    .filter((occurrence) => occurrence.expense.kind === "installment")
    .sort((a, b) => remainingAfter(a) - remainingAfter(b));

  const singles = occurrences.filter((occurrence) => occurrence.expense.kind === "single");

  const fixedTotal = sumAmounts(fixed);
  const installmentTotal = sumAmounts(installments);
  const singleTotal = sumAmounts(singles);
  const total = round2(fixedTotal + installmentTotal + singleTotal);
  const paidTotal = sumAmounts(occurrences.filter((occurrence) => occurrence.paid));

  return {
    month,
    fixed,
    installments,
    singles,
    fixedTotal,
    installmentTotal,
    singleTotal,
    total,
    paidTotal,
    remainingTotal: round2(total - paidTotal),
  };
}

/** `count` meses seguidos a partir de `from`, cada um com as parcelas que terminam nele. */
export function getForecast(expenses: Expense[], from: MonthKey, count = 12): ForecastMonth[] {
  return Array.from({ length: count }, (_, index) => {
    const summary = summarizeMonth(expenses, shiftMonth(from, index));
    return {
      ...summary,
      ending: summary.installments.filter((occurrence) => getLastMonth(occurrence.expense) === summary.month),
    };
  });
}

/** Tudo o que ainda falta pagar em parcelas, de `from` em diante (sem as já marcadas como pagas). */
export function getOpenInstallmentsTotal(expenses: Expense[], from: MonthKey): number {
  let total = 0;
  for (const expense of expenses) {
    if (expense.deletedAt || expense.kind !== "installment") continue;

    const lastMonth = getLastMonth(expense) ?? expense.startMonth;
    const first = expense.startMonth > from ? expense.startMonth : from;
    for (let month = first; month <= lastMonth; month = shiftMonth(month, 1)) {
      if (!expense.paidMonths.includes(month)) total += expense.amount;
    }
  }
  return round2(total);
}

function applyFixedEdit(
  expense: FixedExpense,
  input: Extract<ExpenseEditInput, { kind: "fixed" }>
): FixedExpense {
  const renamed = { ...expense, name: input.name };
  // Só o nome mudou: não mexe nos valores (nem apaga reajustes de meses seguintes).
  if (input.amount === fixedAmountInMonth(expense, input.month)) return renamed;

  return { ...renamed, ...changeAmount(expense, input.month, input.amount, input.scope) };
}

function applyInstallmentEdit(
  expense: InstallmentExpense,
  input: Extract<ExpenseEditInput, { kind: "installment" }>
): InstallmentExpense {
  const startMonth = shiftMonth(input.month, 1 - input.currentNumber);
  return {
    ...expense,
    name: input.name,
    amount: input.amount,
    installments: input.installments,
    startMonth,
    // Mudou o calendário das parcelas: um encerramento antigo deixa de fazer sentido.
    endMonth: startMonth === expense.startMonth ? expense.endMonth : null,
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Gravações

export async function createExpense(input: NewExpenseInput): Promise<void> {
  const now = new Date().toISOString();
  const base = {
    id: crypto.randomUUID(),
    name: input.name,
    endMonth: null,
    paidMonths: [],
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };

  if (input.kind === "fixed") {
    await expenseRepository.insertExpense({
      ...base,
      kind: "fixed",
      startMonth: input.month,
      amounts: { [input.month]: input.amount },
      overrides: {},
    });
    return;
  }

  if (input.kind === "single") {
    await expenseRepository.insertExpense({ ...base, kind: "single", startMonth: input.month, amount: input.amount });
    return;
  }

  if (input.currentNumber > input.installments) throw new Error("Parcela atual maior que o total");
  await expenseRepository.insertExpense({
    ...base,
    kind: "installment",
    startMonth: shiftMonth(input.month, 1 - input.currentNumber),
    amount: input.amount,
    installments: input.installments,
  });
}

export async function editExpense(id: string, input: ExpenseEditInput): Promise<void> {
  await expenseRepository.updateExpense(id, (expense) => {
    if (expense.kind === "fixed" && input.kind === "fixed") return applyFixedEdit(expense, input);
    if (expense.kind === "installment" && input.kind === "installment") return applyInstallmentEdit(expense, input);
    if (expense.kind === "single" && input.kind === "single") {
      return { ...expense, name: input.name, amount: input.amount };
    }
    throw new Error("O tipo do gasto não pode ser alterado");
  });
}

function withPaid(expense: Expense, month: MonthKey, paid: boolean): Expense {
  const others = expense.paidMonths.filter((key) => key !== month);
  return { ...expense, paidMonths: paid ? [...others, month] : others };
}

export async function setPaid(id: string, month: MonthKey, paid: boolean): Promise<void> {
  await expenseRepository.updateExpense(id, (expense) => withPaid(expense, month, paid));
}

/** Marca (ou desmarca) várias contas do mês de uma vez. */
export async function setAllPaid(ids: readonly string[], month: MonthKey, paid: boolean): Promise<void> {
  await expenseRepository.updateExpenses(ids, (expense) => withPaid(expense, month, paid));
}

function findExpense(id: string): Expense {
  const expense = expenseRepository.readAllExpenses().find((item) => item.id === id);
  if (!expense) throw new Error("Gasto não encontrado");
  return expense;
}

/** O que `stopExpense`/`deleteExpense` mudam — guardado para o "Desfazer". */
export type RemovalSnapshot = Pick<Expense, "id" | "endMonth" | "deletedAt">;

/** Soft delete: o gasto some de todos os meses, mas o registro continua guardado. */
export async function deleteExpense(id: string): Promise<RemovalSnapshot> {
  const expense = findExpense(id);
  const previous = { id, endMonth: expense.endMonth, deletedAt: expense.deletedAt };
  const deletedAt = new Date().toISOString();
  await expenseRepository.updateExpense(id, (current) => ({ ...current, deletedAt }));
  return previous;
}

/**
 * Faz o gasto deixar de contar de `month` em diante, preservando os meses anteriores.
 * Se `month` é o primeiro mês dele, não sobra nada: vira remoção.
 */
export async function stopExpense(id: string, month: MonthKey): Promise<RemovalSnapshot> {
  const expense = findExpense(id);
  if (month <= expense.startMonth) return deleteExpense(id);

  await expenseRepository.updateExpense(id, (current) => ({ ...current, endMonth: shiftMonth(month, -1) }));
  return { id, endMonth: expense.endMonth, deletedAt: expense.deletedAt };
}

export async function undoRemoval({ id, endMonth, deletedAt }: RemovalSnapshot): Promise<void> {
  await expenseRepository.updateExpense(id, (expense) => ({ ...expense, endMonth, deletedAt }));
}

/** Quantos meses entram na média dos avulsos: o suficiente para um mês atípico não mandar, sem olhar longe demais. */
const SINGLE_AVERAGE_MONTHS = 6;

/**
 * O primeiro mês com gastos no app. Os parcelados não contam: uma compra já em andamento é cadastrada com o mês da
 * primeira parcela, que pode ser de antes de a pessoa usar o app.
 */
function getFirstTrackedMonth(expenses: Expense[]): MonthKey | null {
  return (
    expenses
      .filter((expense) => !expense.deletedAt && expense.kind !== "installment")
      .map((expense) => expense.startMonth)
      .sort()[0] ?? null
  );
}

/**
 * O gasto médio com avulsos nos até 6 meses que terminam em `month` (inclusive). Um mês sem avulso conta como zero, mas
 * só desde o primeiro com gastos no app: os anteriores não são meses sem gasto, são meses sem registro.
 */
export function averageSingleTotal(expenses: Expense[], month: MonthKey): number {
  const first = getFirstTrackedMonth(expenses);
  if (first === null || first > month) return 0;

  const months = Math.min(SINGLE_AVERAGE_MONTHS, monthsBetween(first, month) + 1);
  let total = 0;
  for (let offset = 0; offset < months; offset++) {
    total += summarizeMonth(expenses, shiftMonth(month, -offset)).singleTotal;
  }
  return round2(total / months);
}
