import { expenseEditSchema, newExpenseSchema } from "@/schemas/expense.schema";
import type { ExpenseEditInput, NewExpenseInput } from "@/schemas/expense.schema";
import * as expenseService from "@/services/expense.service";
import type { RemovalSnapshot } from "@/services/expense.service";
import type { MonthKey } from "@/types/month";

interface ExpenseActionState {
  error?: string;
}

interface RemovalActionState extends ExpenseActionState {
  snapshot?: RemovalSnapshot;
}

const SAVE_ERROR = "Não foi possível salvar. Confira a internet e tente de novo.";

export async function createExpenseAction(input: NewExpenseInput): Promise<ExpenseActionState> {
  const parsed = newExpenseSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };

  try {
    await expenseService.createExpense(parsed.data);
    return {};
  } catch {
    return { error: SAVE_ERROR };
  }
}

export async function editExpenseAction(id: string, input: ExpenseEditInput): Promise<ExpenseActionState> {
  const parsed = expenseEditSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };

  try {
    await expenseService.editExpense(id, parsed.data);
    return {};
  } catch {
    return { error: SAVE_ERROR };
  }
}

export async function setPaidAction(id: string, month: MonthKey, paid: boolean): Promise<ExpenseActionState> {
  try {
    await expenseService.setPaid(id, month, paid);
    return {};
  } catch {
    return { error: SAVE_ERROR };
  }
}

export async function setAllPaidAction(
  ids: readonly string[],
  month: MonthKey,
  paid: boolean
): Promise<ExpenseActionState> {
  try {
    await expenseService.setAllPaid(ids, month, paid);
    return {};
  } catch (error: unknown) {
    console.error("[action:setAllPaid]", error);
    return { error: SAVE_ERROR };
  }
}

export async function stopExpenseAction(id: string, month: MonthKey): Promise<RemovalActionState> {
  try {
    return { snapshot: await expenseService.stopExpense(id, month) };
  } catch {
    return { error: SAVE_ERROR };
  }
}

export async function deleteExpenseAction(id: string): Promise<RemovalActionState> {
  try {
    return { snapshot: await expenseService.deleteExpense(id) };
  } catch {
    return { error: SAVE_ERROR };
  }
}

export async function undoRemovalAction(snapshot: RemovalSnapshot): Promise<ExpenseActionState> {
  try {
    await expenseService.undoRemoval(snapshot);
    return {};
  } catch {
    return { error: SAVE_ERROR };
  }
}
