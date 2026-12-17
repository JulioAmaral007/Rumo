"use client";

import { memo } from "react";
import { CreditCard, Lightbulb } from "lucide-react";

import { Card } from "@/components/ui/card";
import { monthName } from "@/lib/month";
import { cn, formatCurrencyBRL, round2 } from "@/lib/utils";
import type { CategoryTotal } from "@/services/house-summary.service";
import type { HouseSettings, PurchaseCategory } from "@/types/house";
import type { MonthKey } from "@/types/month";

import { CATEGORY_META, getCategoryGoal } from "./category";

const CATEGORIES: readonly PurchaseCategory[] = ["market", "fuel", "meat", "installment", "other"];
/** Folga acima do maior valor, para a marca da meta não encostar na ponta da barra. */
const SCALE_ROOM = 1.15;

interface InvoiceCardProps {
  month: MonthKey;
  totals: Record<PurchaseCategory, CategoryTotal>;
  invoice: number;
  goals: HouseSettings["goals"];
  isOpen: boolean;
  className?: string;
}

/** O cartão da casa: a fatura por categoria, cada uma contra a meta do mês. */
export const InvoiceCard = memo(function InvoiceCard({ month, totals, invoice, goals, isOpen, className }: InvoiceCardProps) {
  const scale = SCALE_ROOM * Math.max(...CATEGORIES.map((key) => totals[key].total), goals.market, goals.meat, goals.fuel);
  const daily = round2(totals.market.total + totals.meat.total + totals.fuel.total);
  const planned = round2(goals.market + goals.meat + goals.fuel);
  const left = round2(planned - daily);

  return (
    <Card className={cn("flex flex-col gap-5", className)}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="flex items-center gap-2.5 text-[20px] font-semibold text-ink">
            <CreditCard className="h-5 w-5" strokeWidth={1.8} aria-hidden />
            Cartão da casa
          </h2>
          <p className="text-[13px] text-faint">
            Fatura de {monthName(month)}, {isOpen ? "em aberto" : "fechada"}
          </p>
        </div>
        <div className="flex flex-col items-end">
          <strong className="money text-[30px] leading-none text-ink">{formatCurrencyBRL(invoice)}</strong>
          <span className="text-[13px] text-muted">entra nas contas da casa</span>
        </div>
      </div>

      {invoice > 0 && (
        <div aria-hidden className="flex h-3 gap-[3px] overflow-hidden rounded-full">
          {CATEGORIES.filter((key) => totals[key].total > 0).map((key) => (
            <span
              key={key}
              className={cn("basis-0 rounded-[3px] motion-size", CATEGORY_META[key].dot)}
              style={{ flexGrow: totals[key].total }}
            />
          ))}
        </div>
      )}

      <ul>
        {CATEGORIES.map((key) => {
          const { total, count } = totals[key];
          const goal = getCategoryGoal(goals, key);
          const difference = goal === null ? 0 : round2(goal - total);
          const isOver = difference < 0;
          return (
            <li key={key} className="flex flex-col gap-2 border-t border-line py-3.5 @container">
              <div className="flex items-center justify-between gap-3">
                <span className="flex min-w-0 items-center gap-2.5">
                  <span aria-hidden className={cn("h-2.5 w-2.5 flex-none rounded-[3px]", CATEGORY_META[key].dot)} />
                  <span className="flex min-w-0 flex-col">
                    <span className="text-[15px] font-semibold text-ink">{CATEGORY_META[key].plural}</span>
                    <span className="text-[12px] text-faint">
                      {goal !== null ? `meta ${formatCurrencyBRL(goal)}` : key === "installment" ? "compras antigas" : "fora das metas"} · {count}{" "}
                      {count === 1 ? "compra" : "compras"}
                    </span>
                  </span>
                </span>
                <span className="flex flex-none flex-col items-end">
                  <strong className="money text-[15px] text-ink">{formatCurrencyBRL(total)}</strong>
                  <span className={cn("text-[12px] font-semibold", goal === null ? "text-faint" : isOver ? "text-bad" : "text-good")}>
                    {goal === null
                      ? "sem meta"
                      : isOver
                        ? `passou ${formatCurrencyBRL(-difference)}`
                        : `sobram ${formatCurrencyBRL(difference)}`}
                  </span>
                </span>
              </div>
              <div aria-hidden className="relative h-2.5 rounded-full bg-sunken">
                <span
                  className={cn("block h-full rounded-full motion-size", isOver ? "bg-bad" : CATEGORY_META[key].dot)}
                  style={{ width: `${(total / scale) * 100}%` }}
                />
                {goal !== null && (
                  <span className="absolute -top-1 h-[18px] w-0.5 bg-ink" style={{ left: `${(goal / scale) * 100}%` }} />
                )}
              </div>
            </li>
          );
        })}
      </ul>

      <p className="mt-auto flex gap-3 rounded-[16px] bg-sunken px-4 py-3.5 text-[14px] leading-relaxed text-muted">
        <Lightbulb className="mt-0.5 h-[18px] w-[18px] flex-none text-good" aria-hidden />
        <span>
          No dia a dia foram <strong className="money text-ink">{formatCurrencyBRL(daily)}</strong> dos{" "}
          {formatCurrencyBRL(planned)} previstos.{" "}
          {left >= 0
            ? `Ainda sobram ${formatCurrencyBRL(left)}${isOpen ? " até o fechamento" : ""}.`
            : `Passou ${formatCurrencyBRL(-left)} do previsto.`}
        </span>
      </p>
    </Card>
  );
});
