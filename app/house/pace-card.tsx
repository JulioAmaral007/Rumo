"use client";

import { memo } from "react";
import { Gauge } from "lucide-react";

import { Card } from "@/components/ui/card";
import { monthName } from "@/lib/month";
import { capitalize, cn, formatCurrencyBRL, round2 } from "@/lib/utils";
import type { Pace } from "@/services/house-compare.service";

const percent = (value: number, of: number) => `${Math.min(100, (value / Math.max(1, of)) * 100)}%`;

interface PaceCardProps {
  pace: Pace;
  className?: string;
}

/** O dia a dia do cartão numa frase e numa barra: quanto foi da meta e se está adiantado ou não para o dia. */
export const PaceCard = memo(function PaceCard({ pace, className }: PaceCardProps) {
  const { lines, days, elapsed, goal, spent, perWeekLeft } = pace;
  const isRunning = elapsed > 0 && elapsed < days;
  // Com a fatura aberta compara com o que caberia até hoje; fechada, com a meta inteira.
  const expected = isRunning ? round2((goal * elapsed) / days) : goal;
  const difference = round2(spent - expected);
  const isOver = difference > 0;
  const sameDay = lines.map((line) => ({ month: line.month, value: line.points[Math.min(elapsed, line.points.length) - 1] ?? 0 }));
  const highest = Math.max(1, ...sameDay.map((item) => item.value));

  return (
    <Card className={cn("flex flex-col gap-5", className)}>
      <div className="flex flex-col gap-1">
        <h3 className="flex items-center gap-2.5 text-[20px] font-semibold text-ink">
          <Gauge className="h-5 w-5" strokeWidth={1.8} aria-hidden />
          Ritmo do mês
        </h3>
        <p className="text-[13px] text-faint">Mercado, carne e gasolina</p>
      </div>

      {elapsed === 0 ? (
        <p className="py-10 text-center text-[13px] text-muted">A fatura ainda não começou.</p>
      ) : (
        <>
          <div className="flex flex-col gap-3">
            <p className="text-[13px] text-muted">
              <strong className="money text-[30px] leading-none text-ink">{formatCurrencyBRL(spent)}</strong> de{" "}
              {formatCurrencyBRL(goal)}
            </p>
            <div aria-hidden className="relative h-4 rounded-full bg-sunken">
              <span className={cn("block h-full rounded-full motion-size", isOver ? "bg-bad" : "bg-surplus")} style={{ width: percent(spent, goal) }} />
              {isRunning && <span className="absolute -top-1 h-6 w-0.5 bg-ink" style={{ left: percent(expected, goal) }} />}
            </div>
            <p className={cn("text-[14px] font-semibold", isOver ? "text-bad" : "text-good")}>
              {formatCurrencyBRL(Math.abs(difference))} {isOver ? "acima" : "abaixo"} {isRunning ? "do esperado para hoje" : "da meta"}
            </p>
          </div>

          {sameDay.length > 1 && (
            <div className="flex flex-col gap-2">
              <p className="eyebrow">{isRunning ? "No mesmo dia da fatura" : "Total da fatura"}</p>
              <ul className="flex flex-col gap-2">
                {sameDay.map((item, index) => (
                  <li key={item.month} className="grid grid-cols-[5rem_1fr_auto] items-center gap-2 text-[13px]">
                    <span className={index === 0 ? "font-semibold text-ink" : "text-muted"}>{capitalize(monthName(item.month))}</span>
                    <span aria-hidden className="h-2">
                      <span className={cn("block h-full rounded-full motion-size", index === 0 ? "bg-surplus" : "bg-faint/40")} style={{ width: percent(item.value, highest) }} />
                    </span>
                    <span className="money text-ink">{formatCurrencyBRL(item.value)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {isRunning && (
            <p className="mt-auto rounded-[16px] bg-sunken px-4 py-3.5 text-[13px] text-muted">
              {perWeekLeft === null ? (
                "A meta do mês já foi alcançada."
              ) : (
                <>
                  Dá para gastar <strong className="money text-ink">{formatCurrencyBRL(perWeekLeft)}</strong> por semana até fechar.
                </>
              )}
            </p>
          )}
        </>
      )}
    </Card>
  );
});
