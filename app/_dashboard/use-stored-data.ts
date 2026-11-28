"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";

import { dataStore } from "@/repositories/data-store";
import type { AppData } from "@/types/app-data";

type StoredDataState = { status: "loading" } | { status: "error" } | ({ status: "ready" } & AppData);

/**
 * Salário, gastos e valores guardados da conta: carregados do banco ao abrir, atualizados a cada gravação e
 * buscados de novo quando a aba volta a ficar à vista (o que foi lançado em outro aparelho aparece aí).
 */
export function useStoredData(): StoredDataState {
  const state = useSyncExternalStore(dataStore.subscribe, dataStore.getState, dataStore.getServerState);

  useEffect(() => {
    void dataStore.refresh();

    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") void dataStore.refresh();
    };
    // Fechar ou recarregar com gravação na fila perderia o lançamento: o navegador pergunta antes.
    const warnWhileSaving = (event: BeforeUnloadEvent) => {
      if (dataStore.hasPendingWrites()) event.preventDefault();
    };
    document.addEventListener("visibilitychange", refreshWhenVisible);
    window.addEventListener("beforeunload", warnWhileSaving);
    return () => {
      document.removeEventListener("visibilitychange", refreshWhenVisible);
      window.removeEventListener("beforeunload", warnWhileSaving);
    };
  }, []);

  return useMemo<StoredDataState>(
    () => (state.status === "ready" ? { status: "ready", ...state.data } : state),
    [state]
  );
}
