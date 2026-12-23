"use client";

import { memo } from "react";
import { ArrowDownRight, ArrowUpRight, Tag, TriangleAlert } from "lucide-react";

import { Card } from "@/components/ui/card";
import { dayMonthLabel } from "@/lib/month";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import type { PriceChange } from "@/services/receipt-metrics.service";
import { PRICE_ALERT_THRESHOLD, type PriceAlert } from "@/services/receipt-products.service";

interface PricesCardProps {
  changes: PriceChange[];
  /** O que ficou mais caro desde a compra anterior. */
  alerts: PriceAlert[];
  months: number;
  className?: string;
}

/** Os produtos cujo preço mudou entre a primeira e a última nota do período, no mesmo mercado (filiais da mesma rede contam juntas). */
export const PricesCard = memo(function PricesCard({ changes, alerts, months, className }: PricesCardProps) {
  return (
    <Card className={cn("flex flex-col gap-4", className)}>
      <div className="flex flex-col gap-1">
        <h3 className="flex items-center gap-2.5 text-[17px] font-semibold text-ink">
          <Tag className="h-5 w-5" strokeWidth={1.8} aria-hidden />
          Preços que mudaram
        </h3>
        <p className="text-[12.5px] text-faint">
          Da primeira à última nota em {months} {months === 1 ? "fatura" : "faturas"}
        </p>
      </div>

      {alerts.length > 0 && (
        <section aria-labelledby="price-alerts" className="flex flex-col gap-2.5 rounded-[16px] bg-sunken px-4 py-3.5">
          <h4 id="price-alerts" className="flex items-center gap-2 text-[12.5px] font-semibold text-bad">
            <TriangleAlert className="h-4 w-4 flex-none" aria-hidden />
            Subiu desde a última compra
          </h4>
          <ul className="flex flex-col gap-2">
            {alerts.map((alert) => (
              <li key={alert.key} className="flex items-baseline justify-between gap-3 text-[12.5px]">
                <span className="min-w-0">
                  <span className="block truncate text-ink">{alert.name}</span>
                  <span className="text-[12px] text-faint">
                    {formatCurrencyBRL(alert.previous.price)} em {dayMonthLabel(alert.previous.date)} →{" "}
                    {formatCurrencyBRL(alert.latest.price)} em {dayMonthLabel(alert.latest.date)} (por {alert.unit})
                  </span>
                </span>
                <span className="money flex-none font-semibold text-bad">
                  +{(alert.change * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%
                  <span className="sr-only"> mais caro</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="text-[12px] text-faint">
            Avisa a partir de {Math.round(PRICE_ALERT_THRESHOLD * 100)}% de alta, no mesmo mercado.
          </p>
        </section>
      )}

      {changes.length === 0 ? (
        <p className="py-8 text-center text-[12.5px] leading-relaxed text-muted">
          Aparecem quando o mesmo produto estiver em duas notas do mesmo mercado (ou de lojas da mesma rede), em dias diferentes.
        </p>
      ) : (
        <ul className="flex flex-col divide-y divide-line">
          {changes.map((change) => {
            const isUp = change.change > 0;
            const Icon = isUp ? ArrowUpRight : ArrowDownRight;
            return (
              <li key={change.key} className="flex items-center justify-between gap-3 py-3 text-[12.5px]">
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
