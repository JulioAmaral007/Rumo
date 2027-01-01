"use client";

import { memo } from "react";
import { Layers } from "lucide-react";

import { Card } from "@/components/ui/card";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import { PRODUCT_GROUP_LABELS } from "@/services/product-group.service";
import { formatReceiptMonths } from "@/services/receipt-months.service";
import type { GroupStat } from "@/services/receipt-products.service";

import { GroupBar } from "./group-bar";
import { PRODUCT_GROUP_META } from "./product-group-meta";

interface ProductTypesCardProps {
  groups: GroupStat[];
  months: number;
  className?: string;
}

/** Para onde vai o dinheiro das notas, por tipo de produto: carne, laticínios, limpeza e o resto. */
export const ProductTypesCard = memo(function ProductTypesCard({ groups, months, className }: ProductTypesCardProps) {
  return (
    <Card className={cn("flex flex-col gap-5", className)}>
      <div className="flex flex-col gap-1">
        <h3 className="flex items-center gap-2.5 text-[17px] font-semibold text-ink">
          <Layers className="h-5 w-5" strokeWidth={1.8} aria-hidden />
          Por tipo de produto
        </h3>
        <p className="text-[12.5px] text-faint">
          O que as notas de {months} {months === 1 ? "fatura" : "faturas"} compraram
        </p>
      </div>

      {groups.length === 0 ? (
        <p className="py-8 text-center text-[12.5px] text-muted">Nenhuma nota lida nesse período.</p>
      ) : (
        <>
          <GroupBar groups={groups} />
          <ul className="flex flex-col divide-y divide-line">
            {groups.map((group) => {
              const { fill, icon: Icon } = PRODUCT_GROUP_META[group.group];
              return (
                <li key={group.group} className="flex items-start justify-between gap-3 py-3 text-[12.5px]">
                  <span className="flex min-w-0 items-start gap-3">
                    <span aria-hidden className="mt-0.5 flex h-8 w-8 flex-none items-center justify-center rounded-full bg-sunken">
                      <Icon className="h-4 w-4 text-muted" strokeWidth={1.8} />
                    </span>
                    <span className="min-w-0">
                      <span className="flex items-center gap-2 text-ink">
                        <span aria-hidden className={cn("h-2.5 w-2.5 flex-none rounded-[3px]", fill)} />
                        {PRODUCT_GROUP_LABELS[group.group]}
                      </span>
                      {/* O produto que mais pesou fica em "Notas do mercado" ("O que mais pesa"): aqui, só o tipo. */}
                      <span className="block text-[12px] text-faint">
                        {group.lines} {group.lines === 1 ? "item" : "itens"}, em {formatReceiptMonths(group.months)}
                      </span>
                    </span>
                  </span>
                  <span className="flex-none text-right">
                    <span className="money block font-semibold text-ink">{formatCurrencyBRL(group.spent)}</span>
                    <span className="money text-[12px] text-faint">{Math.round(group.share * 100)}%</span>
                  </span>
                </li>
              );
            })}
          </ul>
          <p className="text-[12px] text-faint">
            O tipo é deduzido do nome impresso na nota, então alguns itens podem cair em &quot;Outros&quot;.
          </p>
        </>
      )}
    </Card>
  );
});
