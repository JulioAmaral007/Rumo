"use client";

import { useState } from "react";
import { Pencil, X } from "lucide-react";
import { toast } from "sonner";

import { setPaidAction, stopExpenseAction, undoRemovalAction } from "@/actions/expense.actions";
import { Sheet } from "@/components/ui/sheet";
import { ToggleCheck } from "@/components/ui/toggle-check";
import { monthLabel, monthShortLabel } from "@/lib/month";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import * as expenseService from "@/services/expense.service";
import type { Occurrence } from "@/types/expense";

import { ExpenseForm } from "./expense-form";
import { RowActions } from "./row-actions";
import { showRemovalToast } from "./removal-toast";

interface ExpenseRowProps {
  occurrence: Occurrence;
}

/** Linha de apoio dos parcelados: medidor, qual é a parcela e quando acaba. */
function InstallmentDetail({ occurrence }: { occurrence: Occurrence }) {
  const { expense, installmentNumber } = occurrence;
  if (expense.kind !== "installment" || installmentNumber === null) return null;

  const lastMonth = expenseService.getLastMonth(expense);
  const ending =
    lastMonth === occurrence.month ? "última" : lastMonth ? `até ${monthShortLabel(lastMonth)}` : null;

  return (
    <span className="mt-1 flex items-center gap-2.5">
      <span className="hidden h-[5px] w-12 flex-none overflow-hidden rounded-full bg-raised @xs:block" aria-hidden>
        <span
          className="block h-full rounded-full bg-parcel motion-size"
          style={{ width: `${(installmentNumber / expense.installments) * 100}%` }}
        />
      </span>
      {/* Em card estreito, a forma curta: "8/10 · até jan/27". Segue a largura do card, não a da tela. */}
      <span className="truncate text-[12px] text-muted">
        <span className="hidden @lg:inline">Parcela </span>
        {installmentNumber}
        <span className="hidden @lg:inline"> de </span>
        <span className="@lg:hidden">/</span>
        {expense.installments}
        {ending && ` · ${ending}`}
      </span>
    </span>
  );
}

export function ExpenseRow({ occurrence }: ExpenseRowProps) {
  const { expense, month, amount, paid } = occurrence;
  const [isEditing, setIsEditing] = useState(false);
  const isFirstMonth = month === expense.startMonth;

  async function handleTogglePaid() {
    const result = await setPaidAction(expense.id, month, !paid);
    if (result.error) toast.error(result.error);
  }

  async function handleRemove() {
    const result = await stopExpenseAction(expense.id, month);
    if (!result.snapshot) {
      toast.error(result.error);
      return;
    }

    showRemovalToast(
      isFirstMonth ? `“${expense.name}” removido.` : `“${expense.name}” não conta mais a partir de ${monthLabel(month)}.`,
      result.snapshot,
      undoRemovalAction
    );
  }

  return (
    <li className="group animate-fade flex min-h-12 items-center gap-1.5 rounded-[14px] border-t border-line px-1 transition-colors hover:bg-sunken">
      <span className="flex h-11 w-9 flex-none items-center justify-center">
        <ToggleCheck checked={paid} onClick={handleTogglePaid} aria-label={`${expense.name}: pago`} />
      </span>
      <button
        type="button"
        onClick={() => setIsEditing(true)}
        title="Editar"
        className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 self-stretch rounded-md py-2.5 pr-1 pl-2 text-left"
      >
        <span className="min-w-0 flex-1">
          <span className={cn("block truncate text-[15px] font-medium", paid ? "text-faint line-through" : "text-ink")}>
            {expense.name}
          </span>
          <InstallmentDetail occurrence={occurrence} />
        </span>
        <span className={cn("money flex-none text-[15px] font-semibold", paid ? "text-faint" : "text-ink")}>
          {formatCurrencyBRL(amount)}
        </span>
        <span className="sr-only">, editar</span>
      </button>
      <RowActions
        actions={[
          { icon: Pencil, label: `Editar ${expense.name}`, onClick: () => setIsEditing(true) },
          {
            icon: X,
            label: isFirstMonth ? `Remover ${expense.name}` : `Encerrar ${expense.name} a partir deste mês`,
            onClick: handleRemove,
          },
        ]}
      />
      {isEditing && (
        <Sheet title="Editar gasto" onClose={() => setIsEditing(false)}>
          <ExpenseForm month={month} occurrence={occurrence} onClose={() => setIsEditing(false)} />
        </Sheet>
      )}
    </li>
  );
}
