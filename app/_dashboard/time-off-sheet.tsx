"use client";

import { useMemo, useSyncExternalStore } from "react";

import { Sheet } from "@/components/ui/sheet";
import { dataStore } from "@/repositories/data-store";
import { withHouseShare } from "@/services/house-share.service";

import { TimeOffForm } from "./lazy-forms";

interface TimeOffSheetProps {
  today: string;
  initialDate: string;
  onClose: () => void;
}

/** A janela das folgas planejadas. Continua aberta depois de marcar: a folga nova aparece na lista. */
export function TimeOffSheet({ today, initialDate, onClose }: TimeOffSheetProps) {
  const state = useSyncExternalStore(dataStore.subscribe, dataStore.getState, dataStore.getServerState);
  const expenses = useMemo(
    () => (state.status === "ready" ? withHouseShare(state.data.expenses, state.data.linkedHouse, today) : []),
    [state, today]
  );
  if (state.status !== "ready") return null;

  return (
    <Sheet
      variant="modal"
      title="Planejar folgas"
      subtitle="Os dias marcados saem do salário previsto."
      subtitleOnPhone
      onClose={onClose}
    >
      <TimeOffForm income={state.data.income} expenses={expenses} today={today} initialDate={initialDate} />
    </Sheet>
  );
}
