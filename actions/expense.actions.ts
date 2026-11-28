import { expenseEditSchema, newExpenseSchema } from "@/schemas/expense.schema";
import type { ExpenseEditInput, NewExpenseInput } from "@/schemas/expense.schema";
import * as expenseService from "@/services/expense.service";
import type { RemovalSnapshot } from "@/services/expense.service";
import type { MonthKey } from "@/types/month";

export interface ExpenseActionState {
  error?: string;
}

export interface RemovalActionState extends ExpenseActionState {
  snapshot?: RemovalSnapshot;
}

const SAVE_ERROR = "Não foi possível salvar neste navegador. Tente de novo.";

export function createExpenseAction(input: NewExpenseInput): ExpenseActionState {
  const parsed = newExpenseSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };

  try {
    expenseService.createExpense(parsed.data);
    return {};
  } catch {
    return { error: SAVE_ERROR };
  }
}

export function editExpenseAction(id: string, input: ExpenseEditInput): ExpenseActionState {
  const parsed = expenseEditSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };

  try {
    expenseService.editExpense(id, parsed.data);
    return {};
  } catch {
    return { error: SAVE_ERROR };
  }
}

export function setPaidAction(id: string, month: MonthKey, paid: boolean): ExpenseActionState {
  try {
    expenseService.setPaid(id, month, paid);
    return {};
  } catch {
    return { error: SAVE_ERROR };
  }
}

export function stopExpenseAction(id: string, month: MonthKey): RemovalActionState {
  try {
    return { snapshot: expenseService.stopExpense(id, month) };
  } catch {
    return { error: SAVE_ERROR };
  }
}

export function deleteExpenseAction(id: string): RemovalActionState {
  try {
    return { snapshot: expenseService.deleteExpense(id) };
  } catch {
    return { error: SAVE_ERROR };
  }
}

export function undoRemovalAction(snapshot: RemovalSnapshot): ExpenseActionState {
  try {
    expenseService.undoRemoval(snapshot);
    return {};
  } catch {
    return { error: SAVE_ERROR };
  }
}
