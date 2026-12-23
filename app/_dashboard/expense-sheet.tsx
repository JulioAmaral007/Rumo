"use client";

import { useSyncExternalStore } from "react";

import { Sheet } from "@/components/ui/sheet";
import { dayMonthLabel, getDueDate, monthLabel } from "@/lib/month";
import { capitalize } from "@/lib/utils";
import { dataStore } from "@/repositories/data-store";
import { EMPTY_PAY_CYCLE } from "@/schemas/pay-cycle.schema";
import { getPayCycle } from "@/services/pay-cycle.service";
import type { Occurrence } from "@/types/expense";
import type { PayCycleRules } from "@/types/income";
import type { MonthKey } from "@/types/month";

import { ExpenseForm } from "./lazy-forms";

interface ExpenseSheetProps {
  month: MonthKey;
  /** Presente ao editar. */
  occurrence?: Occurrence;
  onClose: () => void;
}

/** "Dezembro de 2026 · ciclo 26/11 → 25/12 · vence em 10/01": em que mês o gasto cai e quando se paga. */
function describeMonth(month: MonthKey, rules: PayCycleRules): string {
  const { start, end } = getPayCycle(month, rules);
  return `${capitalize(monthLabel(month))} · ciclo ${dayMonthLabel(start)} → ${dayMonthLabel(end)} · vence em ${dayMonthLabel(getDueDate(month))}`;
}

/** A janela de cadastro e edição de gasto: central no desktop, folha inferior no celular. */
export function ExpenseSheet({ month, occurrence, onClose }: ExpenseSheetProps) {
  const state = useSyncExternalStore(dataStore.subscribe, dataStore.getState, dataStore.getServerState);
  const payCycle = state.status === "ready" ? state.data.income.payCycle : EMPTY_PAY_CYCLE;

  return (
    <Sheet
      variant="modal"
      title={occurrence ? "Editar gasto" : "Novo gasto"}
      subtitle={describeMonth(month, payCycle)}
      onClose={onClose}
    >
      {/* A `key` recomeça o formulário se o mês mudar com ele aberto. */}
      <ExpenseForm key={month} month={month} occurrence={occurrence} onClose={onClose} />
    </Sheet>
  );
}
