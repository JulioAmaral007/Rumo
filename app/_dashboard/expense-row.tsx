"use client";

import { useState } from "react";
import { Pencil, X } from "lucide-react";
import { toast } from "sonner";

import { setPaidAction, stopExpenseAction, undoRemovalAction } from "@/actions/expense.actions";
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
    <span className="flex items-center gap-2">
      <span className="hidden h-1.5 w-12 flex-none overflow-hidden rounded-full bg-parcel/20 @sm:block" aria-hidden>
        <span
          className="block h-full rounded-full bg-parcel"
          style={{ width: `${(installmentNumber / expense.installments) * 100}%` }}
        />
      </span>
      {/* Em card estreito, a forma curta: "8/10 · até jan/27". Segue a largura do card, não a da tela. */}
      <span className="truncate text-[11.5px] text-muted">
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

  function handleTogglePaid() {
    const result = setPaidAction(expense.id, month, !paid);
    if (result.error) toast.error(result.error);
  }

  function handleRemove() {
    const result = stopExpenseAction(expense.id, month);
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

  if (isEditing) {
    return (
      <li>
        <ExpenseForm month={month} occurrence={occurrence} onClose={() => setIsEditing(false)} />
      </li>
    );
  }

  return (
    <li className="group flex min-h-10 items-center gap-2.5 border-b border-line/70 py-1 last:border-b-0">
      <ToggleCheck checked={paid} onClick={handleTogglePaid} aria-label={`${expense.name}: pago`} />
      <button
        type="button"
        onClick={() => setIsEditing(true)}
        title="Editar"
        className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 self-stretch rounded-md text-left"
      >
        <span className="min-w-0 flex-1">
          <span className={cn("block truncate text-[13px] font-medium", paid ? "text-muted line-through" : "text-ink")}>
            {expense.name}
          </span>
          <InstallmentDetail occurrence={occurrence} />
        </span>
        <span className={cn("money flex-none text-[13.5px] font-bold", paid ? "text-muted" : "text-ink")}>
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
    </li>
  );
}
