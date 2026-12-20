"use client";

import { memo } from "react";
import { ShoppingBasket } from "lucide-react";

import { BigMoney } from "@/components/ui/big-money";
import { Card } from "@/components/ui/card";
import { dayMonthLabel } from "@/lib/month";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import type { FoodMonthStatus, HouseWeek } from "@/services/house-summary.service";
import type { WeekMix } from "@/services/receipt-products.service";

import { FoodWeekRow } from "./food-week-row";

interface FoodWeekCardProps {
  weeks: HouseWeek[];
  /** O mês contra a meta de mercado + carne e cada semana contra a sua parte. */
  food: FoodMonthStatus;
  /** De que cada semana foi feita, pelas notas lidas (só as semanas que têm nota). */
  mixes: WeekMix[];
  className?: string;
}

/** Comida da semana: quanto ainda cabe nesta semana, o mês contra a meta e cada semana contra a sua parte. */
export const FoodWeekCard = memo(function FoodWeekCard({ weeks, food, mixes, className }: FoodWeekCardProps) {
  // A mesma escala em todas as barras, para as semanas se compararem.
  const scale = Math.max(food.equal * 1.25, ...food.weeks.map((week) => Math.max(week.spent, week.share)), 1);

  return (
    <Card className={cn("flex flex-col gap-4", className)}>
      <div className="flex flex-col gap-1">
        <h2 className="flex items-center gap-2.5 text-[20px] font-semibold text-ink">
          <ShoppingBasket className="h-5 w-5" strokeWidth={1.8} aria-hidden />
          Comida da semana
        </h2>
        <p className="text-[13px] text-faint">Mercado + carne · meta de {formatCurrencyBRL(food.budget)} no mês, dividida pelas semanas</p>
      </div>

      <FoodSummary weeks={weeks} food={food} />

      <ul className="flex flex-col gap-4">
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
              isLast={index === weeks.length - 1}
              mix={mixes.find((item) => item.number === week.number)}
            />
          );
        })}
      </ul>

      <p className="mt-auto text-[12px] leading-relaxed text-faint">
        O traço marca a parte de cada semana. Se uma semana gasta mais que a parte dela, a diferença (verde mais claro) sai
        das semanas seguintes, que ficam menores. Só fica listrado o que passa da meta do mês. O que uma semana não gasta não
        passa para a próxima.
      </p>
    </Card>
  );
});

interface FoodSummaryProps {
  weeks: HouseWeek[];
  food: FoodMonthStatus;
}

/** A resposta do card: quanto ainda cabe nesta semana (ou como o mês fechou) e o mês contra a meta. */
function FoodSummary({ weeks, food }: FoodSummaryProps) {
  const { current } = food;
  const currentWeek = weeks.find((week) => week.status === "current");
  const hasStarted = weeks.some((week) => week.status !== "future");
  const monthScale = Math.max(food.budget, food.spent, 1);

  return (
    <div className="flex flex-col gap-4 rounded-[18px] bg-sunken p-4">
      {current && currentWeek ? (
        <div className="flex flex-col gap-1">
          <p className="eyebrow">
            Esta semana · {dayMonthLabel(currentWeek.start)} a {dayMonthLabel(currentWeek.end)}
          </p>
          {/* Só passar da meta do mês é estouro; passar da parte da semana só diminui as próximas. */}
          {/* Sinal e valor numa linha só, pela base do número (o "+" sozinho quebrava antes do valor). */}
          <p
            className={cn(
              "display flex items-baseline gap-0.5 whitespace-nowrap text-[36px] leading-none font-semibold",
              current.over > 0 ? "text-bad" : "text-ink"
            )}
          >
            {/* No tamanho do "R$" do BigMoney (0.62em), para o sinal não ficar maior que o símbolo ao lado. */}
            {current.over > 0 && (
              <span aria-hidden className="text-[0.62em] font-semibold tracking-normal">
                +
              </span>
            )}
            <BigMoney value={current.over > 0 ? current.over : current.left} />
          </p>
          <p className="text-[14px] text-muted">
            {current.over > 0
              ? "passou da meta do mês nesta semana"
              : current.borrowed > 0
                ? `cabe nesta semana: a parte dela (${formatCurrencyBRL(current.share)}) acabou e ${formatCurrencyBRL(current.borrowed)} vieram das próximas semanas`
                : current.left > 0
                  ? `ainda cabe nesta semana, de ${formatCurrencyBRL(current.share)}`
                  : `cabe nesta semana: a parte dela (${formatCurrencyBRL(current.share)}) acabou`}
          </p>
        </div>
      ) : !hasStarted ? (
        <div className="flex flex-col gap-1">
          <p className="eyebrow">Por semana</p>
          <p className="display text-[36px] leading-none font-semibold text-ink">
            <BigMoney value={food.equal} />
          </p>
          <p className="text-[14px] text-muted">dá para gastar em cada uma das {weeks.length} semanas</p>
        </div>
      ) : null}

      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-[13px]">
          <span className="text-muted">
            {current || !hasStarted ? "No mês" : "O mês fechou em"}{" "}
            <strong className="money text-ink">{formatCurrencyBRL(food.spent)}</strong> de {formatCurrencyBRL(food.budget)}
          </span>
          <span className={cn("money font-semibold", food.over > 0 ? "text-bad" : "text-good")}>
            {food.over > 0
              ? `▲ passou ${formatCurrencyBRL(food.over)} da meta`
              : `${current || !hasStarted ? "restam" : "sobrou"} ${formatCurrencyBRL(food.left)}`}
          </span>
        </div>
        <div aria-hidden className="relative flex h-2 gap-0.5 overflow-hidden rounded-full bg-surface">
          <span className="h-full rounded-l-full bg-parcel motion-size" style={{ width: `${(Math.min(food.spent, food.budget) / monthScale) * 100}%` }} />
          {food.over > 0 && (
            <span className="hatch-over h-full rounded-r-full bg-bad/40 motion-size" style={{ width: `${(food.over / monthScale) * 100}%` }} />
          )}
        </div>
      </div>
    </div>
  );
}
