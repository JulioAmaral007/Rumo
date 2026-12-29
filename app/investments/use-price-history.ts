"use client";

import { useEffect, useRef } from "react";

import { recordPricesAction } from "@/actions/price-history.actions";
import { getMarketPrices, mergeDayPrices } from "@/services/price-history.service";
import type { AssetSummary } from "@/types/asset";
import type { PriceHistory } from "@/types/price-history";

/**
 * Guarda os preços de hoje quando as cotações chegam: o preço de um dia que passou não dá para buscar depois.
 * `history` nulo (dados carregando, ou banco sem a tabela) não grava nada.
 */
export function useRecordPrices(history: PriceHistory | null, summary: AssetSummary, today: string, isReady: boolean): void {
  // Uma tentativa por conjunto de preços: se a gravação falhar, a cópia volta atrás, e insistir aqui não teria fim.
  const attempted = useRef<string | null>(null);
  useEffect(() => {
    if (!history || !isReady) return;
    const prices = getMarketPrices(summary);
    if (!mergeDayPrices(history, today, prices)) return;
    const key = JSON.stringify([today, prices]);
    if (attempted.current === key) return;
    attempted.current = key;
    // Sem aviso na falha: ninguém pediu esta gravação, e a próxima visita do dia tenta outra vez.
    void recordPricesAction({ date: today, prices });
  }, [history, summary, today, isReady]);
}
