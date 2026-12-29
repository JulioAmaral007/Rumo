"use client";

import { useEffect, useMemo, useRef } from "react";

import { setYieldSettingsAction } from "@/actions/investment.actions";
import { todayDateValue } from "@/lib/month";
import { getOfficialCdi, getRateUpdate } from "@/services/cdi.service";
import type { Asset } from "@/types/asset";
import type { CdiDay, CdiHistory } from "@/types/cdi";
import type { Portfolio } from "@/types/investment";

import { cdiUrl } from "./market-urls";
import { useMarketData } from "./use-market-data";

const NO_DAYS: CdiDay[] = [];

/**
 * O CDI do Banco Central. Quando a taxa salva é uma que ele já publicou e trocou, grava a nova; uma taxa digitada pela
 * pessoa fica. `portfolio` nulo (dados carregando, conta da casa) não busca nada.
 */
export function useCdi(assets: Asset[], portfolio: Portfolio | null) {
  const { data, isLoading } = useMarketData<CdiHistory>(portfolio ? cdiUrl(assets, todayDateValue()) : null);
  const days = data?.days ?? NO_DAYS;
  const official = useMemo(() => getOfficialCdi(days), [days]);

  // Uma tentativa por taxa: se a gravação falhar, a tela volta à antiga, e tentar de novo aqui não teria fim.
  const attempted = useRef<number | null>(null);
  const savedRate = portfolio?.cdiRate ?? null;
  const cdiPercent = portfolio?.cdiPercent ?? null;
  useEffect(() => {
    if (savedRate === null || cdiPercent === null) return;
    const cdiRate = getRateUpdate(savedRate, days);
    if (cdiRate === null || attempted.current === cdiRate) return;
    attempted.current = cdiRate;
    // Sem aviso na falha: ninguém pediu esta gravação, e a próxima visita tenta outra vez.
    void setYieldSettingsAction({ cdiRate, cdiPercent });
  }, [savedRate, cdiPercent, days]);

  return { days, official, isLoading: isLoading && !data };
}
