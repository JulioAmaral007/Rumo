"use client";

import { useCallback } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { isMonthKey, currentMonthKey, todayDateValue } from "@/lib/month";
import type { MonthKey } from "@/types/month";

const MONTH_PARAM = "month";

/**
 * Mês exibido na página, guardado na URL (`?month=2026-11`) para que o mês
 * sobreviva a recarregar a página e possa ser favoritado. Sem o parâmetro,
 * vale o `currentMonth` da página: o do calendário ou, no painel, o do ciclo do salário em que hoje cai.
 */
export function useSelectedMonth(
  currentMonth: MonthKey = currentMonthKey(todayDateValue())
): [MonthKey, (month: MonthKey) => void] {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const raw = searchParams.get(MONTH_PARAM);
  const month = raw && isMonthKey(raw) ? raw : currentMonth;

  const setMonth = useCallback(
    (next: MonthKey) => {
      const params = new URLSearchParams(searchParams.toString());
      // O mês atual fica fora da URL: assim cada página abre no seu, que pode não ser o mesmo.
      if (next === currentMonth) params.delete(MONTH_PARAM);
      else params.set(MONTH_PARAM, next);
      const query = params.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [currentMonth, pathname, router, searchParams]
  );

  return [month, setMonth];
}
