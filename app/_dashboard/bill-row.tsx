"use client";

import { useState } from "react";
import { LifeBuoy, Pencil, X } from "lucide-react";
import { toast } from "sonner";

import { setPaidAction, stopExpenseAction, undoRemovalAction } from "@/actions/expense.actions";
import { ToggleCheck } from "@/components/ui/toggle-check";
import { monthLabel, monthShortLabel } from "@/lib/month";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import * as expenseService from "@/services/expense.service";
import { isReserveExpense } from "@/services/reserve-expense.service";
import type { Occurrence } from "@/types/expense";

import { describeDeposit } from "./describe-deposit";
import { ExpenseSheet } from "./expense-sheet";
import { IconCheck } from "./icon-check";
import { AMOUNT_COLUMN_CLASS, RowActions } from "./row-actions";
import { showRemovalToast } from "./removal-toast";

/** Um quadradinho por parcela (as já vencidas apagadas), qual é a deste mês e quando a compra acaba. */
function InstallmentTrack({ occurrence }: { occurrence: Occurrence }) {
  const { expense, installmentNumber, month } = occurrence;
  if (expense.kind !== "installment" || installmentNumber === null) return null;

  const lastMonth = expenseService.getLastMonth(expense);
  const ending = lastMonth === month ? "última" : lastMonth ? `até ${monthShortLabel(lastMonth)}` : null;

  return (
    <span className="flex items-center -mt-1 gap-3 pb-2.5 pl-[38px]">
      <span className="flex min-w-0 flex-1 gap-[3px]" aria-hidden>
        {Array.from({ length: expense.installments }, (_, index) => (
          <span
            key={index}
            className={cn("h-1.5 min-w-0 flex-1 rounded-[3px]", index < installmentNumber - 1 ? "bg-faint" : "bg-parcel")}
          />
        ))}
      </span>
      <span className="flex-none text-[13px] text-muted">
        {installmentNumber} de {expense.installments}
        {ending && `, ${ending}`}
      </span>
    </span>
  );
}

/** Uma conta do mês: o que marca como paga, o nome (um toque edita) e o valor. */
export function BillRow({ occurrence }: { occurrence: Occurrence }) {
  const { expense, month, amount, paid } = occurrence;
  const [isEditing, setIsEditing] = useState(false);
  const isFirstMonth = month === expense.startMonth;
  const isReserve = isReserveExpense(expense);

  async function handleTogglePaid() {
    const result = await setPaidAction([expense.id], month, !paid);
    if (result.error) toast.error(result.error);
    else if (result.deposited) toast.success(describeDeposit(result.deposited));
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
    <li className="group animate-fade border-t border-line">
      <div className="relative flex min-h-11 items-center gap-3">
        <span className="flex w-[26px] flex-none justify-center">
          {isReserve ? (
            <IconCheck icon={LifeBuoy} checked={paid} onClick={handleTogglePaid} aria-label={`${expense.name}: guardada`} />
          ) : (
            <ToggleCheck checked={paid} onClick={handleTogglePaid} aria-label={`${expense.name}: pago`} />
          )}
        </span>
        <button
          type="button"
          onClick={() => setIsEditing(true)}
          title="Editar"
          className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-md py-1.5 text-left"
        >
          <span className="flex min-w-0 flex-1 flex-col [@media(hover:hover)]:@md:mr-16">
            <span className={cn("text-[15px] font-medium break-words", paid ? "text-faint" : "text-ink")}>{expense.name}</span>
            {isReserve && (
              <span className="text-[13px] text-muted">{paid ? "Guardada neste mês" : "Ao marcar, entra no saldo da reserva"}</span>
            )}
          </span>
          <span className={cn("money text-[15px] font-semibold", AMOUNT_COLUMN_CLASS, paid ? "text-faint" : "text-ink")}>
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
      </div>
      <InstallmentTrack occurrence={occurrence} />
      {isEditing && <ExpenseSheet month={month} occurrence={occurrence} onClose={() => setIsEditing(false)} />}
    </li>
  );
}
