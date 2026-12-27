"use client";

import { useSyncExternalStore } from "react";

import { Sheet } from "@/components/ui/sheet";
import { dataStore } from "@/repositories/data-store";

import { TimeOffForm } from "./lazy-forms";

interface TimeOffSheetProps {
  today: string;
  initialDate: string;
  onClose: () => void;
}

/** A janela das folgas planejadas. Continua aberta depois de marcar: a folga nova aparece na lista. */
export function TimeOffSheet({ today, initialDate, onClose }: TimeOffSheetProps) {
  const state = useSyncExternalStore(dataStore.subscribe, dataStore.getState, dataStore.getServerState);
  if (state.status !== "ready") return null;

  return (
    <Sheet
      variant="modal"
      title="Planejar folgas"
      subtitle="Os dias marcados saem do salário previsto."
      subtitleOnPhone
      onClose={onClose}
    >
      <TimeOffForm income={state.data.income} expenses={state.data.expenses} today={today} initialDate={initialDate} />
    </Sheet>
  );
}
