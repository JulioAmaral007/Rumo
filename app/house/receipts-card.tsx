"use client";

import { memo } from "react";
import { ScanLine } from "lucide-react";

import { Card } from "@/components/ui/card";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import type { ReceiptStats } from "@/services/receipt-metrics.service";
import { formatReceiptMonths } from "@/services/receipt-months.service";

interface ReceiptsCardProps {
  stats: ReceiptStats;
  /** Quantas faturas o período tem (3, 6 ou 12). */
  months: number;
  className?: string;
}

const formatQuantity = (quantity: number) => quantity.toLocaleString("pt-BR", { maximumFractionDigits: 3 });

/** O que as notas lidas mostram do mercado: quanto foi, onde e quais produtos mais pesaram. */
export const ReceiptsCard = memo(function ReceiptsCard({ stats, months, className }: ReceiptsCardProps) {
  const widest = Math.max(0.01, ...stats.topItems.map((item) => item.share));

  return (
    <Card className={cn("@container flex flex-col gap-5", className)}>
      <div className="flex flex-col gap-1">
        <h3 className="flex items-center gap-2.5 text-[17px] font-semibold text-ink">
          <ScanLine className="h-5 w-5" strokeWidth={1.8} aria-hidden />
          Notas do mercado
        </h3>
        <p className="text-[12.5px] text-faint">
          {months} {months === 1 ? "fatura" : "faturas"} · {stats.receipts} {stats.receipts === 1 ? "nota lida" : "notas lidas"}
        </p>
      </div>

      {stats.receipts === 0 ? (
        <p className="py-8 text-center text-[12.5px] text-muted">Nenhuma nota lida nesse período.</p>
      ) : (
        <>
          <dl className="grid grid-cols-3 gap-3">
            {[
              { label: "Nas notas", value: formatCurrencyBRL(stats.spent) },
              { label: "Por ida", value: formatCurrencyBRL(stats.averageTicket) },
              { label: "Itens lidos", value: String(stats.itemLines) },
            ].map((stat) => (
              <div key={stat.label} className="flex min-w-0 flex-col gap-1 rounded-[16px] bg-sunken px-3.5 py-3">
                <dt className="eyebrow">{stat.label}</dt>
                <dd className="money text-[15px] font-semibold text-ink @sm:text-[17px]">{stat.value}</dd>
              </div>
            ))}
          </dl>

          <section aria-labelledby="receipt-items" className="flex flex-col gap-3">
            <h4 id="receipt-items" className="eyebrow">
              O que mais pesa
            </h4>
            <ul className="flex flex-col gap-3.5">
              {stats.topItems.map((item) => (
                <li key={item.key} className="flex flex-col gap-1.5 text-[12.5px]">
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="min-w-0 truncate text-ink">{item.name}</span>
                    <span className="money flex-none font-semibold text-ink">{formatCurrencyBRL(item.spent)}</span>
                  </span>
                  <span aria-hidden className="h-2 overflow-hidden rounded-full bg-sunken">
                    <span
                      className="motion-size block h-full rounded-full bg-parcel"
                      style={{ width: `${(item.share / widest) * 100}%` }}
                    />
                  </span>
                  <span className="text-[12px] text-faint">
                    {item.storeName !== null && `${item.storeName} · `}
                    {Math.round(item.share * 100)}% das notas · {item.times} {item.times === 1 ? "vez" : "vezes"}, em{" "}
                    {formatReceiptMonths(item.months)} ·{" "}
                    {formatQuantity(item.quantity)} {item.unit} · média {formatCurrencyBRL(item.averagePrice)}/{item.unit}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="receipt-stores" className="flex flex-col gap-3">
            <h4 id="receipt-stores" className="eyebrow">
              Onde comprou
            </h4>
            <ul className="flex flex-col divide-y divide-line">
              {stats.stores.map((store) => (
                <li key={store.key} className="flex items-baseline justify-between gap-3 py-2.5 text-[12.5px]">
                  <span className="min-w-0">
                    <span className="block truncate text-ink">{store.name}</span>
                    <span className="text-[12px] text-faint">
                      {store.visits} {store.visits === 1 ? "ida" : "idas"}, em {formatReceiptMonths(store.months)} ·{" "}
                      {formatCurrencyBRL(store.averageTicket)} por ida
                      {store.branches > 1 && ` · ${store.branches} lojas da rede`}
                    </span>
                  </span>
                  <span className="money flex-none font-semibold text-ink">{formatCurrencyBRL(store.spent)}</span>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </Card>
  );
});
