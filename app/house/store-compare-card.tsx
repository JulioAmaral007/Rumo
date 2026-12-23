"use client";

import { memo } from "react";
import { Check, Store } from "lucide-react";

import { Card } from "@/components/ui/card";
import { dayMonthLabel } from "@/lib/month";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import type { StoreComparison } from "@/services/receipt-products.service";

interface StoreCompareCardProps {
  comparison: StoreComparison;
  months: number;
  className?: string;
}

/** O mesmo produto em mercados diferentes: onde saiu mais barato, e quanto de diferença. */
export const StoreCompareCard = memo(function StoreCompareCard({ comparison, months, className }: StoreCompareCardProps) {
  const { stores, products, compared } = comparison;

  return (
    <Card className={cn("flex flex-col gap-4", className)}>
      <div className="flex flex-col gap-1">
        <h3 className="flex items-center gap-2.5 text-[17px] font-semibold text-ink">
          <Store className="h-5 w-5" strokeWidth={1.8} aria-hidden />
          Mercado a mercado
        </h3>
        <p className="text-[12.5px] text-faint">
          Preço da última nota de cada mercado, em {months} {months === 1 ? "fatura" : "faturas"}
        </p>
      </div>

      {compared === 0 ? (
        <p className="py-8 text-center text-[12.5px] leading-relaxed text-muted">
          Aparece quando o mesmo produto, com o mesmo nome na nota, estiver em notas de dois mercados diferentes.
        </p>
      ) : (
        <>
          <ul className="flex flex-wrap gap-2">
            {stores.map((store) => (
              <li key={store.key} className="rounded-full bg-sunken px-3 py-1.5 text-[12px] text-muted">
                <strong className="text-ink">{store.name}</strong> · mais barato em{" "}
                <strong className="money text-ink">
                  {store.cheapest} de {compared}
                </strong>
              </li>
            ))}
          </ul>

          <ul className="flex flex-col divide-y divide-line">
            {products.map((product) => (
              <li key={`${product.name}|${product.unit}`} className="flex flex-col gap-2 py-3 text-[12.5px]">
                <span className="flex items-baseline justify-between gap-3">
                  <span className="min-w-0 truncate text-ink">{product.name}</span>
                  <span className="money flex-none text-[12px] font-semibold text-muted">
                    até {Math.round(product.spread * 100)}% de diferença
                  </span>
                </span>
                <ul className="flex flex-col gap-1">
                  {product.prices.map((price, index) => (
                    <li key={price.storeKey} className="flex items-baseline justify-between gap-3">
                      <span className={cn("flex min-w-0 items-center gap-1.5", index === 0 ? "text-good" : "text-muted")}>
                        {index === 0 && <Check className="h-3.5 w-3.5 flex-none" strokeWidth={2.4} aria-hidden />}
                        <span className="truncate">{price.storeName}</span>
                        {index === 0 && <span className="flex-none text-[11px] font-semibold">mais barato</span>}
                        <span className="flex-none text-[12px] text-faint">· {dayMonthLabel(price.date)}</span>
                      </span>
                      <span className={cn("money flex-none", index === 0 ? "font-semibold text-good" : "text-ink")}>
                        {formatCurrencyBRL(price.price)}
                        <span className="text-[12px] font-normal text-faint">/{product.unit}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
          <p className="text-[12px] text-faint">
            Só entram produtos com o mesmo nome nas duas notas; datas diferentes podem pesar no preço.
            {compared > products.length && ` Mostrando os ${products.length} de maior diferença, de ${compared}.`}
          </p>
        </>
      )}
    </Card>
  );
});
