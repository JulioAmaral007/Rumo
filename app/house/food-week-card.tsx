"use client";

import { memo } from "react";
import { ShoppingBasket } from "lucide-react";

import { Card } from "@/components/ui/card";
import { CardTitle } from "@/components/ui/card-title";
import { formatCurrencyBRL } from "@/lib/utils";
import type { FoodMonthStatus, HouseWeek } from "@/services/house-summary.service";
import type { WeekMix } from "@/services/receipt-products.service";
import type { HouseSettings } from "@/types/house";

import { FoodWeekRow } from "./food-week-row";

interface FoodWeekCardProps {
  weeks: HouseWeek[];
  /** O mês contra a meta de mercado + carne e cada semana contra a sua parte. */
  food: FoodMonthStatus;
  /** De que cada semana foi feita, pelas notas lidas (só as semanas que têm nota). */
  mixes: WeekMix[];
  goals: HouseSettings["goals"];
  className?: string;
}

/** A resposta do card: quanto ainda cabe nesta semana (ou por semana, ou como o mês fechou). */
function describeTitle(weeks: HouseWeek[], food: FoodMonthStatus): string {
  const { current } = food;
  if (current) {
    if (current.over > 0) return `Passou ${formatCurrencyBRL(current.over)} da meta do mês`;
    if (current.borrowed > 0) return `Esta semana já pegou ${formatCurrencyBRL(current.borrowed)} das próximas`;
    return current.left > 0 ? `Ainda cabem ${formatCurrencyBRL(current.left)} nesta semana` : "A parte desta semana acabou";
  }
  if (weeks.every((week) => week.status === "future")) return `Dá para gastar ${formatCurrencyBRL(food.equal)} por semana`;
  return food.over > 0
    ? `O mês passou ${formatCurrencyBRL(food.over)} da meta`
    : `O mês fechou com ${formatCurrencyBRL(food.left)} de sobra`;
}

/** Comida da semana: cada semana da fatura contra a sua parte da meta de mercado + carne. */
export const FoodWeekCard = memo(function FoodWeekCard({ weeks, food, mixes, goals, className }: FoodWeekCardProps) {
  // A mesma escala em todas as barras, para as semanas se compararem.
  const scale = Math.max(food.equal * 1.25, ...food.weeks.map((week) => Math.max(week.spent, week.share)), 1);
  const hasGoals = goals.market + goals.meat > 0;

  return (
    <Card className={className}>
      <div className="flex h-full flex-col gap-5">
        <CardTitle
          icon={ShoppingBasket}
          title={describeTitle(weeks, food)}
          subtitle={
            <>
              Mercado e carne, pela data da compra. No mês, <span className="money">{formatCurrencyBRL(food.spent)}</span> de{" "}
              <span className="money">{formatCurrencyBRL(food.budget)}</span>.
            </>
          }
        />
        <ul>
          {weeks.map((week, index) => {
            const status = food.weeks[index];
            if (!status) return null;
            return (
              <FoodWeekRow
                key={week.number}
                week={week}
                status={status}
                equal={food.equal}
                scale={scale}
                mix={mixes.find((item) => item.number === week.number)}
              />
            );
          })}
        </ul>
        <p className="mt-auto text-[13px] text-muted">
          {hasGoals
            ? `As metas do mês, ${formatCurrencyBRL(goals.market)} de mercado e ${formatCurrencyBRL(goals.meat)} de carne, `
            : `${formatCurrencyBRL(food.budget)} no mês `}
          dão <strong className="money text-ink">{formatCurrencyBRL(food.equal)} por semana</strong>. O traço marca a parte
          de cada semana: o que passa dela (verde claro) sai das seguintes, e só fica listrado o que passa da meta do mês.
        </p>
      </div>
    </Card>
  );
});
