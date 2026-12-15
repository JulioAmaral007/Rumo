"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";

import { parseTimer, readRawTimer, subscribeTimer, writeTimer } from "@/lib/work-timer-storage";
import * as workTimerService from "@/services/work-timer.service";

const TICK_MS = 1000;

/**
 * O cronômetro de hoje: a hora em que o período começou fica no localStorage (sobrevive a recarregar a página e é a
 * mesma em duas abas) e o tempo é calculado do relógio a cada segundo, nunca somado por ticks.
 */
export function useWorkTimer(today: string, limitMinutes: number) {
  const raw = useSyncExternalStore(subscribeTimer, readRawTimer, () => null);
  const { startMinute } = useMemo(() => parseTimer(raw, today), [raw, today]);
  const counting = startMinute !== null;
  const [secondsOfDay, setSecondsOfDay] = useState(() => workTimerService.getSecondsOfDay(new Date()));

  useEffect(() => {
    if (!counting) return;
    const tick = () => setSecondsOfDay(workTimerService.getSecondsOfDay(new Date()));
    const interval = window.setInterval(tick, TICK_MS);
    // Ao voltar para a aba, atualiza já em vez de esperar o próximo segundo.
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [counting]);

  /** Muda a hora de início do período (`null` limpa e para o relógio). */
  const setStart = useCallback(
    (nextStartMinute: number | null) => {
      setSecondsOfDay(workTimerService.getSecondsOfDay(new Date()));
      writeTimer({ date: today, startMinute: nextStartMinute });
    },
    [today]
  );

  return {
    startMinute,
    elapsedMs: workTimerService.getElapsedMs(startMinute, secondsOfDay, limitMinutes),
    setStart,
  };
}
