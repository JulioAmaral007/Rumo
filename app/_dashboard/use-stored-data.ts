"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";

import { todayDateValue } from "@/lib/month";
import { dataStore } from "@/repositories/data-store";
import { withHouseShare } from "@/services/house-share.service";
import type { AppData } from "@/types/app-data";

/** A aba voltou à vista: só busca o que mudou em outro aparelho se a última carga tem mais que isto. */
const VISIBLE_REFRESH_MS = 30_000;

type StoredDataState ={ status: "loading" } | { status: "error" } | ({ status: "ready" } & AppData);

/**
 * Salário, gastos e valores guardados da conta: carregados do banco ao abrir, atualizados a cada gravação e
 * buscados de novo quando a aba volta a ficar à vista (o que foi lançado em outro aparelho aparece aí). Os gastos já vêm
 * com a parte da casa, quando a conta está ligada a uma.
 */
export function useStoredData(): StoredDataState {
  const state = useSyncExternalStore(dataStore.subscribe, dataStore.getState, dataStore.getServerState);

  useEffect(() => {
    // Trocar de página não busca de novo: toda gravação já passa pela cópia em memória.
    void dataStore.ensureLoaded();

    // Ir e voltar de aba em poucos segundos não pede tudo de novo ao banco.
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") void dataStore.refreshIfStale(VISIBLE_REFRESH_MS);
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
    () =>
      state.status === "ready"
        ? {
            status: "ready",
            ...state.data,
            expenses: withHouseShare(state.data.expenses, state.data.linkedHouse, todayDateValue()),
          }
        : state,
    [state]
  );
}
