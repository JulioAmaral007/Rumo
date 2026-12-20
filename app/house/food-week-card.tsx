"use client";

import { memo } from "react";
import { ShoppingBasket } from "lucide-react";

import { Card } from "@/components/ui/card";
import { dayMonthLabel } from "@/lib/month";
import { cn, formatCurrencyBRL, round2 } from "@/lib/utils";
import type { HouseWeek, WeekLimit } from "@/services/house-summary.service";
import { PRODUCT_GROUP_LABELS } from "@/services/product-group.service";
import type { WeekMix } from "@/services/receipt-products.service";

import { GroupBar } from "./group-bar";
import { PRODUCT_GROUP_META } from "./product-group-meta";

interface FoodWeekCardProps {
  weeks: HouseWeek[];
  /** O limite de cada semana, já com o excesso das anteriores descontado. */
  limits: WeekLimit[];
  /** De que cada semana foi feita, pelas notas lidas (só as semanas que têm nota). */
  mixes: WeekMix[];
  /** A meta do mês (mercado + carne) que as semanas dividem. */
  monthlyFood: number;
  className?: string;
}

/** Comida da semana: mercado e carne de cada semana da fatura contra o limite. */
export const FoodWeekCard = memo(function FoodWeekCard({ weeks, limits, mixes, monthlyFood, className }: FoodWeekCardProps) {
  const started = weeks.filter((week) => week.status !== "future");
  const within = started.filter((week) => week.spent <= (limits[week.number - 1]?.limit ?? 0)).length;
  const scale = Math.max(...limits.map((item) => item.base * 1.5), ...weeks.map((week) => week.spent), 1);

  return (
    <Card className={cn("flex flex-col gap-4", className)}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="flex items-center gap-2.5 text-[20px] font-semibold text-ink">
            <ShoppingBasket className="h-5 w-5" strokeWidth={1.8} aria-hidden />
            Comida da semana
          </h2>
          <p className="text-[13px] text-faint">Mercado + carne · meta de {formatCurrencyBRL(monthlyFood)} dividida em {weeks.length} semanas</p>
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
          const weekLimit = limits[week.number - 1] ?? { base: 0, limit: 0, carried: 0 };
          const over = round2(week.spent - weekLimit.limit);
          const limitAt = `${(weekLimit.limit / scale) * 100}%`;
          const isFuture = week.status === "future";
          const mix = mixes.find((item) => item.number === week.number);
          // As notas podem somar um pouco mais que a compra (desconto no cartão): a barra não passa do total.
          const uncovered = mix ? Math.max(0, round2(week.spent - mix.covered)) : 0;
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
              {weekLimit.carried > 0 && (
                <p className="text-[12px] text-bad">
                  Limite de {formatCurrencyBRL(weekLimit.limit)}: {formatCurrencyBRL(weekLimit.carried)} a menos por causa
                  do que passou antes
                </p>
              )}
              <div aria-hidden className="relative h-3 rounded-full bg-sunken">
                <span
                  className="absolute inset-y-0 left-0 rounded-l-full bg-parcel motion-size"
                  style={{ width: `${(Math.min(week.spent, weekLimit.limit) / scale) * 100}%` }}
                />
                {over > 0 && (
                  <span
                    className="hatch-over absolute inset-y-0 rounded-r-full bg-bad/40 motion-size"
                    style={{ left: limitAt, width: `${(over / scale) * 100}%` }}
                  />
                )}
                <span className="absolute -top-1 h-5 w-0.5 bg-ink" style={{ left: limitAt }} />
              </div>
              {mix && (
                <div className="mt-1 flex flex-col gap-1.5">
                  <GroupBar groups={mix.groups} rest={uncovered} />
                  <ul className="flex flex-wrap gap-x-3 gap-y-1 text-[12px] text-muted">
                    {mix.groups.map((group) => (
                      <li key={group.group} className="flex items-center gap-1.5">
                        <span aria-hidden className={cn("h-2 w-2 flex-none rounded-[2px]", PRODUCT_GROUP_META[group.group].fill)} />
                        {PRODUCT_GROUP_LABELS[group.group]}{" "}
                        <span className="money font-semibold text-ink">{formatCurrencyBRL(group.spent)}</span>
                      </li>
                    ))}
                    {uncovered > 0 && (
                      <li className="flex items-center gap-1.5 text-faint">
                        <span aria-hidden className="h-2 w-2 flex-none rounded-[2px] bg-sunken ring-1 ring-line" />
                        Sem nota <span className="money font-semibold">{formatCurrencyBRL(uncovered)}</span>
                      </li>
                    )}
                  </ul>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <p className="text-[12px] text-faint">O traço marca o limite; o que passa dele aparece listrado e é descontado do limite da semana seguinte.</p>
    </Card>
  );
});
