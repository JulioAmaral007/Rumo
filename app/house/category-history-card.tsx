"use client";

import { memo } from "react";
import { ChartColumn } from "lucide-react";

import { Card } from "@/components/ui/card";
import { monthShortLabel } from "@/lib/month";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import { PURCHASE_CATEGORIES } from "@/schemas/house.schema";
import type { MonthSnapshot } from "@/services/house-compare.service";
import type { HouseSettings } from "@/types/house";

import { CATEGORY_META, getCategoryGoal } from "./category";

/** Até aqui cabe o valor escrito sobre cada coluna. */
const LABELLED_COLUMNS = 3;

const whole = (value: number) => Math.round(value).toLocaleString("pt-BR");

interface CategoryHistoryCardProps {
  history: MonthSnapshot[];
  goals: HouseSettings["goals"];
  className?: string;
}

/** Cada categoria do cartão mês a mês, contra a meta. */
export const CategoryHistoryCard = memo(function CategoryHistoryCard({ history, goals, className }: CategoryHistoryCardProps) {
  const isLabelled = history.length <= LABELLED_COLUMNS;

  return (
    <Card className={cn("@container flex flex-col gap-4", className)}>
      <div className="flex flex-col gap-1">
        <h3 className="flex items-center gap-2.5 text-[20px] font-semibold text-ink">
          <ChartColumn className="h-5 w-5" strokeWidth={1.8} aria-hidden />
          Cada categoria, mês a mês
        </h3>
        <p className="text-[13px] text-faint">A linha tracejada é a meta. Valores em reais.</p>
      </div>
      <ul className="grid flex-1 grid-cols-1 gap-2.5 @sm:grid-cols-2 @2xl:grid-cols-3">
        {PURCHASE_CATEGORIES.map((key) => {
          const CategoryIcon = CATEGORY_META[key].icon;
          const goal = getCategoryGoal(goals, key);
          const latest = history.at(-1)?.categories[key] ?? 0;
          const highest = 1.2 * Math.max(1, goal ?? 0, ...history.map((item) => item.categories[key]));
          return (
            <li key={key} className="flex flex-col gap-3 rounded-[16px] bg-sunken p-3.5">
              <p className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-[13px] font-semibold text-ink">
                  <CategoryIcon className={cn("h-4 w-4 flex-none", CATEGORY_META[key].tone)} strokeWidth={1.8} aria-hidden />
                  {CATEGORY_META[key].plural}
                </span>
                <span className={cn("text-[11px] font-semibold", goal === null ? "text-faint" : latest > goal ? "text-bad" : "text-good")}>
                  {goal === null ? "sem meta" : latest > goal ? "acima da meta" : "dentro da meta"}
                </span>
              </p>
              <div className="relative flex h-28 items-end justify-center gap-1.5">
                {history.map((item) => (
                  <div key={item.month} className="flex h-full min-w-0 max-w-16 flex-1 flex-col items-center justify-end">
                    <span className={cn("money text-[11px] text-ink", !isLabelled && "sr-only")}>
                      {whole(item.categories[key])}
                    </span>
                    <span
                      aria-hidden
                      className={cn("w-full rounded-[5px] motion-size", CATEGORY_META[key].dot)}
                      style={{ height: `${(item.categories[key] / highest) * 100}%` }}
                    />
                  </div>
                ))}
                {goal !== null && (
                  <span aria-hidden className="absolute inset-x-0 border-t border-dashed border-ink/60" style={{ bottom: `${(goal / highest) * 100}%` }} />
                )}
              </div>
              <div aria-hidden className="flex justify-center gap-1.5">
                {history.map((item) => (
                  <span key={item.month} className="min-w-0 max-w-16 flex-1 text-center text-[11px] text-faint">
                    {monthShortLabel(item.month).slice(0, 3)}
                  </span>
                ))}
              </div>
              {!isLabelled && (
                <p className="text-[12px] text-muted">
                  Último mês: <span className="money text-ink">{formatCurrencyBRL(latest)}</span>
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
});
