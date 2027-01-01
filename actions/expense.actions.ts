import { expenseEditSchema, newExpenseSchema } from "@/schemas/expense.schema";
import type { ExpenseEditInput, NewExpenseInput } from "@/schemas/expense.schema";
import * as billPaymentService from "@/services/bill-payment.service";
import * as expenseService from "@/services/expense.service";
import type { RemovalSnapshot } from "@/services/expense.service";
import type { MonthKey } from "@/types/month";

interface ExpenseActionState {
  error?: string;
}

interface PaidActionState extends ExpenseActionState {
  /** Quanto entrou no saldo da reserva (negativo: saiu); 0 quando nenhuma das contas era a Reserva. */
  deposited?: number;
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

export async function setPaidAction(ids: readonly string[], month: MonthKey, paid: boolean): Promise<PaidActionState> {
  try {
    return { deposited: await billPaymentService.setPaid(ids, month, paid) };
  } catch (error: unknown) {
    console.error("[action:setPaid]", error);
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
