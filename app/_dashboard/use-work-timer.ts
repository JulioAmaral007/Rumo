"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

import { parseTimer, readRawTimer, subscribeTimer, writeTimer } from "@/lib/work-timer-storage";
import * as workTimerService from "@/services/work-timer.service";

const TICK_MS = 1000;

/**
 * Põe o relógio no título da guia enquanto ele conta, para acompanhar com outra aba aberta. Ao parar (ou sair da
 * página) devolve o título de antes, mas só se ninguém o trocou no meio: uma página nova já define o dela.
 */
export function useTimerTabTitle(counting: boolean, clock: string, label: string): void {
  const timerTitle = `${clock} · ${label}`;
  const titleRef = useRef(timerTitle);

  useEffect(() => {
    if (!counting) return;
    const original = document.title;
    return () => {
      if (document.title === titleRef.current) document.title = original;
    };
  }, [counting]);

  useEffect(() => {
    if (!counting) return;
    titleRef.current = timerTitle;
    document.title = timerTitle;
  }, [counting, timerTitle]);
}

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
