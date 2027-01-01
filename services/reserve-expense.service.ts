/**
 * O valor fixo que vai todo mês para a reserva, cadastrado como um gasto fixo (pedido do dono, 2027-01-01). Ele sai do
 * salário como uma conta, mas é dinheiro guardado: sem renda, ninguém precisaria pagá-lo. Por isso fica fora do custo de
 * um mês, a base da reserva e de "Viver de renda". É reconhecido pelo nome, para não precisar de coluna nova.
 */
import { round2 } from "@/lib/utils";
import type { Expense, MonthSummary, Occurrence } from "@/types/expense";

/** Sem acento e em minúsculas. Nomes inteiros: "Reserva do hotel" é uma conta como as outras. */
const RESERVE_NAMES = new Set(["reserva", "reserva de emergencia", "reserva emergencia"]);

export function isReserveName(name: string): boolean {
  return RESERVE_NAMES.has(name.normalize("NFD").replace(/\p{M}/gu, "").trim().toLowerCase());
}

export function isReserveExpense(expense: Expense): boolean {
  return expense.kind === "fixed" && isReserveName(expense.name);
}

/** Os fixos que são mesmo um custo: todos menos o que vai para a reserva. */
export function getFixedCosts(summary: MonthSummary): Occurrence[] {
  return summary.fixed.filter((occurrence) => !isReserveExpense(occurrence.expense));
}

/** O que vai para a reserva no mês; 0 sem esse gasto. */
export function getReserveDeposit(summary: MonthSummary): number {
  return round2(
    summary.fixed.reduce((sum, { expense, amount }) => (isReserveExpense(expense) ? sum + amount : sum), 0)
  );
}

/** A soma dos fixos sem o que vai para a reserva. */
export function getFixedCostTotal(summary: MonthSummary): number {
  return round2(summary.fixedTotal - getReserveDeposit(summary));
}

/** Em quantos meses o valor guardado por mês cobre o que falta, sem contar o rendimento; `null` sem nada a estimar. */
export function getMonthsToSave(missing: number, monthlyDeposit: number): number | null {
  return missing > 0 && monthlyDeposit > 0 ? Math.ceil(round2(missing) / monthlyDeposit) : null;
}
