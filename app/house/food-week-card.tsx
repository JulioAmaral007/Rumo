"use client";

import { memo } from "react";
import { Lightbulb, ShoppingBasket } from "lucide-react";

import { Card } from "@/components/ui/card";
import { dayMonthLabel } from "@/lib/month";
import { cn, formatCurrencyBRL, round2 } from "@/lib/utils";
import type { HouseWeek } from "@/services/house-summary.service";

interface FoodWeekCardProps {
  weeks: HouseWeek[];
  limit: number;
  /** O limite semanal que as metas de mercado e carne permitem. */
  plannedLimit: number;
  className?: string;
}

/** Comida da semana: mercado e carne de cada semana da fatura contra o limite. */
export const FoodWeekCard = memo(function FoodWeekCard({ weeks, limit, plannedLimit, className }: FoodWeekCardProps) {
  const started = weeks.filter((week) => week.status !== "future");
  const within = started.filter((week) => week.spent <= limit).length;
  const scale = Math.max(limit * 1.5, ...weeks.map((week) => week.spent));
  const limitAt = `${(limit / scale) * 100}%`;

  return (
    <Card className={cn("flex flex-col gap-4", className)}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="flex items-center gap-2.5 text-[20px] font-semibold text-ink">
            <ShoppingBasket className="h-5 w-5" strokeWidth={1.8} aria-hidden />
            Comida da semana
          </h2>
          <p className="text-[13px] text-faint">Mercado + carne · limite {formatCurrencyBRL(limit)} por semana</p>
        </div>
        {started.length > 0 && (
          <span
            className={cn(
              "rounded-full bg-sunken px-2.5 py-1 text-[12px] font-semibold",
              within === started.length ? "text-good" : "text-bad"
            )}
          >
            {within} de {started.length} no limite
          </span>
        )}
      </div>

      <ul className="flex flex-col gap-3.5">
        {weeks.map((week) => {
          const over = round2(week.spent - limit);
          const isFuture = week.status === "future";
          return (
            <li key={week.number} className="flex flex-col gap-1.5">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-[13px]">
                <span>
                  <strong className="text-[14px] text-ink">Semana {week.number}</strong>{" "}
                  <span className="text-faint">
                    {dayMonthLabel(week.start)} a {dayMonthLabel(week.end)}
                  </span>
                  {week.status === "current" && (
                    <span className="ml-2 rounded-full bg-ink px-2 py-0.5 text-[11px] font-bold text-on-ink">agora</span>
                  )}
                </span>
                <span>
                  {isFuture && week.spent === 0 ? (
                    <span className="text-faint">—</span>
                  ) : (
                    <>
                      <strong className="money text-ink">{formatCurrencyBRL(week.spent)}</strong>{" "}
                      <span className={cn("money font-semibold", over > 0 ? "text-bad" : "text-good")}>
                        {over > 0 ? `+${formatCurrencyBRL(over)}` : `sobram ${formatCurrencyBRL(-over)}`}
                      </span>
                    </>
                  )}
                </span>
              </div>
              <div aria-hidden className="relative h-3 rounded-full bg-sunken">
                <span
                  className="absolute inset-y-0 left-0 rounded-l-full bg-parcel motion-size"
                  style={{ width: `${(Math.min(week.spent, limit) / scale) * 100}%` }}
                />
                {over > 0 && (
                  <span
                    className="hatch-over absolute inset-y-0 rounded-r-full bg-bad/40 motion-size"
                    style={{ left: limitAt, width: `${(over / scale) * 100}%` }}
                  />
                )}
                <span className="absolute -top-1 h-5 w-0.5 bg-ink" style={{ left: limitAt }} />
              </div>
            </li>
          );
        })}
      </ul>
      <p className="text-[12px] text-faint">O traço marca o limite; o que passa dele aparece listrado.</p>

      {plannedLimit > limit && (
        <p className="mt-auto flex gap-3 rounded-[16px] bg-sunken px-4 py-3.5 text-[14px] leading-relaxed text-muted">
          <Lightbulb className="mt-0.5 h-[18px] w-[18px] flex-none text-good" aria-hidden />
          <span>
            As metas de mercado e carne dão <strong className="money text-ink">{formatCurrencyBRL(plannedLimit)}</strong> por
            semana. Com {formatCurrencyBRL(limit)} o limite não fecha com o plano: ajuste um dos dois em Configurações.
          </span>
        </p>
      )}
    </Card>
  );
});
