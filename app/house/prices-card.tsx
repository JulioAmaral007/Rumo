"use client";

import { memo } from "react";
import { ArrowDownRight, ArrowUpRight, Tag } from "lucide-react";

import { Card } from "@/components/ui/card";
import { dayMonthLabel } from "@/lib/month";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import type { PriceChange } from "@/services/receipt-metrics.service";

interface PricesCardProps {
  changes: PriceChange[];
  months: number;
  className?: string;
}

/** Os produtos cujo preço mudou entre a primeira e a última nota do período, no mesmo mercado (filiais da mesma rede contam juntas). */
export const PricesCard = memo(function PricesCard({ changes, months, className }: PricesCardProps) {
  return (
    <Card className={cn("flex flex-col gap-4", className)}>
      <div className="flex flex-col gap-1">
        <h3 className="flex items-center gap-2.5 text-[20px] font-semibold text-ink">
          <Tag className="h-5 w-5" strokeWidth={1.8} aria-hidden />
          Preços que mudaram
        </h3>
        <p className="text-[13px] text-faint">
          Da primeira à última nota em {months} {months === 1 ? "fatura" : "faturas"}
        </p>
      </div>

      {changes.length === 0 ? (
        <p className="py-8 text-center text-[13px] leading-relaxed text-muted">
          Aparecem quando o mesmo produto estiver em duas notas do mesmo mercado (ou de lojas da mesma rede), em dias diferentes.
        </p>
      ) : (
        <ul className="flex flex-col divide-y divide-line">
          {changes.map((change) => {
            const isUp = change.change > 0;
            const Icon = isUp ? ArrowUpRight : ArrowDownRight;
            return (
              <li key={change.key} className="flex items-center justify-between gap-3 py-3 text-[13px]">
                <span className="min-w-0">
                  <span className="block truncate text-ink">{change.name}</span>
                  <span className="text-[12px] text-faint">
                    {formatCurrencyBRL(change.from.price)} em {dayMonthLabel(change.from.date)} →{" "}
                    {formatCurrencyBRL(change.to.price)} em {dayMonthLabel(change.to.date)} (por {change.unit})
                  </span>
                </span>
                <span
                  className={cn(
                    "money flex flex-none items-center gap-1 rounded-full bg-sunken px-2.5 py-1 text-[12px] font-semibold",
                    isUp ? "text-bad" : "text-good"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden />
                  {isUp ? "+" : "−"}
                  {Math.abs(change.change * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%
                  <span className="sr-only">{isUp ? "mais caro" : "mais barato"}</span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
});
