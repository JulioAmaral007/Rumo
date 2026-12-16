"use client";

import { memo } from "react";

import { Card } from "@/components/ui/card";
import { addDaysToDate, dayMonthLabel, monthName } from "@/lib/month";
import { capitalize, cn, formatCurrencyBRL } from "@/lib/utils";
import type { Pace } from "@/services/house-compare.service";

import { useScrub } from "../_dashboard/use-scrub";

const LINE_STYLES = ["stroke-surplus", "stroke-ink", "stroke-faint"] as const;
const LEGEND_STYLES = ["bg-surplus", "bg-ink", "bg-faint"] as const;
/** Folga acima do maior valor. */
const SCALE_ROOM = 1.1;

interface PaceCardProps {
  pace: Pace;
  /** O primeiro dia da fatura do mês na tela. */
  start: string;
  className?: string;
}

/** O dia a dia do cartão somado, contra os meses anteriores e a meta, e onde ele fecha nesse ritmo. */
export const PaceCard = memo(function PaceCard({ pace, start, className }: PaceCardProps) {
  const { lines, days, elapsed, goal, spent, previousAtSameDay, projected, perDayLeft } = pace;
  const { index, handlers } = useScrub(days);
  const isRunning = elapsed > 0 && elapsed < days;
  const highest = SCALE_ROOM * Math.max(goal, isRunning ? projected : 0, ...lines.flatMap((line) => line.points));
  const x = (day: number) => (day / Math.max(1, days - 1)) * 100;
  const y = (value: number) => 100 - (value / highest) * 100;
  const current = lines[0];
  const previous = lines[1];
  const readDay = index ?? Math.max(0, elapsed - 1);
  const compared = previousAtSameDay ? Math.round((spent / previousAtSameDay - 1) * 100) : null;

  return (
    <Card className={cn("flex flex-col gap-4", className)}>
      <div className="flex flex-col gap-1">
        <h3 className="text-[20px] font-semibold text-ink">Ritmo do cartão no mês</h3>
        <p className="text-[13px] text-faint">Mercado, carne e gasolina somados dia a dia. Arraste para ler.</p>
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-muted">
        {lines.map((line, position) => (
          <li key={line.month} className="flex items-center gap-1.5">
            <span aria-hidden className={cn("h-0.5 w-3.5", LEGEND_STYLES[position])} />
            {capitalize(monthName(line.month))}
          </li>
        ))}
        <li className="flex items-center gap-1.5">
          <span aria-hidden className="w-3.5 border-t-2 border-dashed border-bad" />
          Meta {formatCurrencyBRL(goal)}
        </li>
      </ul>

      <p className="text-[13px] text-muted" aria-live="polite">
        {dayMonthLabel(addDaysToDate(start, readDay))}:{" "}
        {lines
          .filter((line) => line.points[readDay] !== undefined)
          .map((line) => `${monthName(line.month)} ${formatCurrencyBRL(line.points[readDay] ?? 0)}`)
          .join(" · ") || "ainda não chegou"}
      </p>

      <div>
        <div className="relative h-52 touch-pan-y" {...handlers}>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full overflow-visible" aria-hidden>
            <line x1="0" x2="100" y1={y(goal)} y2={y(goal)} className="stroke-bad" strokeDasharray="6 5" vectorEffect="non-scaling-stroke" />
            {lines
              .map((line, position) => (
                <polyline
                  key={line.month}
                  points={line.points.slice(0, days).map((value, day) => `${x(day)},${y(value)}`).join(" ")}
                  fill="none"
                  className={LINE_STYLES[position]}
                  strokeWidth={position === 0 ? 2.5 : 1.5}
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
              ))
              .reverse()}
            {isRunning && (
              <line x1={x(elapsed - 1)} y1={y(spent)} x2="100" y2={y(projected)} className="stroke-surplus" strokeDasharray="3 4" strokeWidth={2} vectorEffect="non-scaling-stroke" />
            )}
            {current && current.points.length > 0 && (
              <line x1={x(readDay)} x2={x(readDay)} y1="0" y2="100" className="stroke-line" vectorEffect="non-scaling-stroke" />
            )}
          </svg>
        </div>
        <p className="mt-1.5 flex justify-between text-[11px] text-faint">
          <span>{dayMonthLabel(start)}</span>
          <span>{dayMonthLabel(addDaysToDate(start, days - 1))}</span>
        </p>
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-2">
        <div className="rounded-[14px] bg-sunken px-3.5 py-3">
          <p className="text-[12px] text-muted">{isRunning ? "Até hoje" : "No mês"}</p>
          <strong className="money text-[20px] text-ink">{formatCurrencyBRL(spent)}</strong>
          <p className="text-[12px] text-faint">
            {elapsed} de {days} dias de fatura
          </p>
        </div>
        {previous && previousAtSameDay !== null && (
          <div className="rounded-[14px] bg-sunken px-3.5 py-3">
            <p className="text-[12px] text-muted">{capitalize(monthName(previous.month))} no mesmo dia</p>
            <strong className="money text-[20px] text-ink">{formatCurrencyBRL(previousAtSameDay)}</strong>
            {compared !== null && (
              <p className={cn("text-[12px] font-semibold", compared > 0 ? "text-bad" : "text-good")}>
                agora {Math.abs(compared)}% {compared > 0 ? "acima" : "abaixo"}
              </p>
            )}
          </div>
        )}
        {isRunning && (
          <div className="rounded-[14px] bg-lime-soft px-3.5 py-3 ring-1 ring-inset ring-lime-line">
            <p className="text-[12px] text-muted">Se continuar assim</p>
            <strong className="money text-[20px] text-ink">{formatCurrencyBRL(projected)}</strong>
            <p className="text-[12px] text-muted">
              {perDayLeft === null
                ? "A meta do mês já foi alcançada."
                : `Dá para gastar ${formatCurrencyBRL(perDayLeft)} por dia até a meta.`}
            </p>
          </div>
        )}
      </div>
    </Card>
  );
});
