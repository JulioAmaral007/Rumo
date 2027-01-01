"use client";

import { useSyncExternalStore } from "react";

import { canOpenHouse } from "@/lib/house-access";
import { dataStore } from "@/repositories/data-store";

/** Se a conta pessoal está ligada a uma casa que ela pode abrir. Só lê o que a página já carregou. */
export function useCanOpenHouse(): boolean {
  const state = useSyncExternalStore(dataStore.subscribe, dataStore.getState, dataStore.getServerState);
  return state.status === "ready" && canOpenHouse(state.data.linkedHouse);
}
