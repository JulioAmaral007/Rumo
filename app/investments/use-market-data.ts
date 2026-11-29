"use client";

import { useCallback, useEffect, useState } from "react";

/** Ao voltar para a aba depois disto, busca de novo: o mesmo prazo do cache de cotações no servidor. */
const STALE_MS = 30 * 60 * 1000;

interface Loaded<T> {
  request: string;
  data: T | null;
  failed: boolean;
}

/**
 * Busca uma das rotas da brapi (`/api/quotes`, `/api/dividends`). `url` nula não busca nada. Enquanto uma busca nova
 * não volta, a resposta anterior continua: os itens dela são por ticker e seguem valendo.
 */
export function useMarketData<T>(url: string | null) {
  const [loaded, setLoaded] = useState<Loaded<T> | null>(null);
  const [attempt, setAttempt] = useState(0);
  const request = `${attempt} ${url ?? ""}`;
  const reload = useCallback(() => setAttempt((value) => value + 1), []);

  useEffect(() => {
    if (!url) return;
    // A resposta de uma busca já substituída é só ignorada, sem cancelar o pedido: no navegador do dono, o
    // cancelamento (`AbortController`) virava um erro não tratado na tela. A rota é do app e o servidor a atende
    // de qualquer forma.
    let isStale = false;
    let fetchedAt = 0;

    async function load(target: string) {
      fetchedAt = Date.now();
      try {
        const response = await fetch(target);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = (await response.json()) as T;
        if (!isStale) setLoaded({ request, data, failed: false });
      } catch (error) {
        if (isStale) return;
        console.error(error);
        setLoaded((previous) => ({ request, data: previous?.data ?? null, failed: true }));
      }
    }

    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible" && Date.now() - fetchedAt > STALE_MS) void load(url);
    };

    void load(url);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    return () => {
      isStale = true;
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, [url, request]);

  return {
    data: url ? (loaded?.data ?? null) : null,
    /** A rota do próprio app não respondeu (os problemas da brapi vêm dentro de `data`). */
    failed: url !== null && loaded?.request === request && loaded.failed,
    isLoading: url !== null && loaded?.request !== request,
    reload,
  };
}
