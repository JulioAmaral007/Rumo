"use client";

import { cn, formatCurrencyBRL } from "@/lib/utils";
import * as workTimerService from "@/services/work-timer.service";

import { useWorkTimer } from "./use-work-timer";

const cellNumber = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });

interface LiveTodayFillProps {
  /** "YYYY-MM-DD" de hoje: o cronômetro é só do dia de hoje. */
  today: string;
  hourlyRate: number;
  /** O que já está lançado hoje (0 sem lançamento): o que o relógio rende entra por cima. */
  base: number;
  /** O valor de uma casa cheia (um dia normal). */
  full: number;
  /** O texto de baixo da casa quando o relógio está parado. */
  idleText: string;
  valueClassName: string;
}

/**
 * A casa de hoje no calendário enchendo conforme o cronômetro de "Lançar hoje": o que o tempo contado já rendeu
 * entra por cima do lançado. Fica num componente à parte para que só ele redesenhe a cada segundo, não o calendário.
 * Não grava nada: o dia só muda quando as horas são salvas.
 */
export function LiveTodayFill({ today, hourlyRate, base, full, idleText, valueClassName }: LiveTodayFillProps) {
  const { elapsedMs } = useWorkTimer(today);
  const live = workTimerService.getElapsedValue(elapsedMs, hourlyRate);
  const total = base + live;
  const complete = total >= full;

  return (
    <>
      {live > 0 && (
        <span
          aria-hidden
          className={cn("motion-size absolute inset-x-0 z-0", complete ? "bg-cell-full" : "bg-chart-soft")}
          style={{
            bottom: `${Math.min(100, (base / full) * 100)}%`,
            height: `${Math.min(100 - Math.min(100, (base / full) * 100), (live / full) * 100)}%`,
          }}
        />
      )}
      <span
        className={cn(valueClassName, "z-10", live > 0 && (total / full >= 0.34 ? "text-on-lime" : "text-ink"))}
        title={live > 0 ? `Contando agora: ${formatCurrencyBRL(total)}` : undefined}
      >
        {live > 0 ? cellNumber.format(total) : idleText}
      </span>
    </>
  );
}
