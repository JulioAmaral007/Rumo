"use client";

import { memo } from "react";
import { CreditCard } from "lucide-react";

import { Card } from "@/components/ui/card";
import { CardTitle } from "@/components/ui/card-title";
import { capitalize, cn, formatCurrencyBRL, round2 } from "@/lib/utils";
import type { CategoryTotal, GoalSettings } from "@/services/house-summary.service";
import type { PurchaseCategory } from "@/types/house";

import { CATEGORY_META, getCategoryGoal } from "./category";

const CATEGORIES: readonly PurchaseCategory[] = ["market", "fuel", "meat", "installment", "other"];
/** Folga acima do maior valor, para a marca da meta não encostar na ponta da barra. */
const SCALE_ROOM = 1.12;
const list = new Intl.ListFormat("pt-BR");

interface CategoryGoalsCardProps {
  totals: Record<PurchaseCategory, CategoryTotal>;
  settings: GoalSettings;
  className?: string;
}

function describeTitle(over: PurchaseCategory[], hasPurchases: boolean): string {
  if (!hasPurchases) return "Nada no cartão ainda";
  if (over.length === 0) return "Tudo dentro da meta";
  const names = list.format(over.map((key) => CATEGORY_META[key].plural.toLowerCase()));
  if (over.length === 1) return over[0] === "installment" ? "Só as parcelas passaram da meta" : `Só ${names} passou da meta`;
  return `${capitalize(names)} passaram da meta`;
}

/** Cada categoria do cartão contra a meta do mês: a barra é o gasto, o traço é a meta. */
export const CategoryGoalsCard = memo(function CategoryGoalsCard({ totals, settings, className }: CategoryGoalsCardProps) {
  // "Outros" só aparece quando tem compra: sem meta e vazio, não diz nada.
  const shown = CATEGORIES.filter((key) => key !== "other" || totals.other.count > 0);
  const scale = Math.max(1, SCALE_ROOM * Math.max(...shown.flatMap((key) => [totals[key].total, getCategoryGoal(settings, key) ?? 0])));
  const isOver = (key: PurchaseCategory) => {
    const goal = getCategoryGoal(settings, key);
    return goal !== null && totals[key].total > goal;
  };

  return (
    <Card className={className}>
      <div className="flex h-full flex-col gap-6">
        <CardTitle
          icon={CreditCard}
          title={describeTitle(shown.filter(isOver), shown.some((key) => totals[key].count > 0))}
          subtitle="O traço marca a meta de cada um."
        />
        <ul className="flex flex-1 flex-col justify-between gap-5">
          {shown.map((key) => {
            const { total, count } = totals[key];
            const goal = getCategoryGoal(settings, key);
            const difference = goal === null ? 0 : round2(goal - total);
            const what = key === "installment" ? (count === 1 ? "parcela" : "parcelas") : count === 1 ? "compra" : "compras";
            return (
              <li key={key} className="flex flex-col gap-2">
                <p className="flex items-baseline justify-between gap-3 text-[15px] font-bold text-ink">
                  <span>{CATEGORY_META[key].plural}</span>
                  <span className="money">{formatCurrencyBRL(total)}</span>
                </p>
                <div aria-hidden className="relative h-[22px] rounded-[7px] bg-track">
                  <span
                    className={cn("motion-size block h-full rounded-[7px]", CATEGORY_META[key].dot)}
                    style={{ width: `${(total / scale) * 100}%` }}
                  />
                  {goal !== null && goal > 0 && (
                    <span
                      className="absolute -top-1 -bottom-1 w-[3px] -translate-x-1/2 rounded-[2px] bg-ink"
                      style={{ left: `${(goal / scale) * 100}%` }}
                    />
                  )}
                </div>
                <p className="flex flex-wrap justify-between gap-x-3 text-[13px]">
                  <span className="text-muted">
                    {count} {what}
                    {goal !== null && `, meta ${formatCurrencyBRL(goal)}`}
                  </span>
                  <span className={cn("font-semibold", goal === null ? "text-muted" : difference < 0 ? "text-bad" : "text-good")}>
                    {goal === null
                      ? "sem meta"
                      : difference < 0
                        ? `▲ passou ${formatCurrencyBRL(-difference)}`
                        : `sobram ${formatCurrencyBRL(difference)}`}
                  </span>
                </p>
              </li>
            );
          })}
        </ul>
      </div>
    </Card>
  );
});
