"use client";

import { memo, useState } from "react";
import { Receipt } from "lucide-react";
import { toast } from "sonner";

import { cyclePurchaseCheckAction } from "@/actions/house.actions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ToggleCheck } from "@/components/ui/toggle-check";
import { splitCardNote } from "@/lib/house-card";
import { dayLabel } from "@/lib/month";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import { PURCHASE_CATEGORIES } from "@/schemas/house.schema";
import type { InvoiceItem } from "@/services/house-summary.service";
import type { PurchaseCategory } from "@/types/house";
import type { MonthKey } from "@/types/month";

import { CATEGORY_META } from "./category";
import { PurchaseForm } from "./purchase-form";

/** Quantas compras aparecem antes do "Ver as outras". */
const VISIBLE_LIMIT = 14;
interface PurchasesCardProps {
  month: MonthKey;
  today: string;
  items: InvoiceItem[];
  people: [string, string];
  onEdit: (id: string) => void;
  className?: string;
}

/** As compras da fatura: lançamento rápido, filtro por categoria e conferência. */
export const PurchasesCard = memo(function PurchasesCard({ month, today, items, people, onEdit, className }: PurchasesCardProps) {
  const [filter, setFilter] = useState<PurchaseCategory | "all">("all");
  const [isExpanded, setIsExpanded] = useState(false);
  const filtered = filter === "all" ? items : items.filter((item) => item.purchase.category === filter);
  const visible = isExpanded ? filtered : filtered.slice(0, VISIBLE_LIMIT);
  const checkedCount = items.filter((item) => item.isChecked).length;
  const filters = [
    { key: "all" as const, label: "Todas", count: items.length },
    ...PURCHASE_CATEGORIES.map((key) => ({
      key,
      label: CATEGORY_META[key].plural,
      count: items.filter((item) => item.purchase.category === key).length,
    })),
  ];

  async function toggle(id: string) {
    const result = await cyclePurchaseCheckAction(id, month);
    if (result.error) toast.error(result.error);
  }

  return (
    <Card className={cn("@container flex flex-col gap-4", className)}>
      <div className="flex flex-col gap-1">
        <h2 className="flex items-center gap-2.5 text-[20px] font-semibold text-ink">
          <Receipt className="h-5 w-5" strokeWidth={1.8} aria-hidden />
          Compras no cartão da casa
        </h2>
        <p className="text-[13px] text-faint">
          {items.length} {items.length === 1 ? "lançamento" : "lançamentos"} nesta fatura · {checkedCount}{" "}
          {checkedCount === 1 ? "conferido" : "conferidos"}
        </p>
      </div>

      <PurchaseForm
        today={today}
        month={month}
        idPrefix="quick-purchase"
        className="rounded-[18px] bg-sunken p-4 ring-1 ring-inset ring-line"
      />

      <div role="group" aria-label="Filtrar compras" className="flex flex-wrap gap-1.5">
        {filters.map((item) => (
          <button
            key={item.key}
            type="button"
            aria-pressed={filter === item.key}
            onClick={() => setFilter(item.key)}
            className={cn(
              "flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold ring-1 ring-inset",
              filter === item.key ? "bg-ink text-on-ink ring-ink" : "text-muted ring-line hover:bg-raised"
            )}
          >
            {item.label}
            <span className="text-[12px] opacity-70">{item.count}</span>
          </button>
        ))}
      </div>

      {filtered.length === 0 && <p className="py-4 text-center text-[13px] text-muted">Nenhuma compra aqui ainda.</p>}

      <p className="text-[12px] text-muted">
        Toque no check para mudar a cor: verde é o cartão de {people[1]}, rosa o de {people[0]}.
      </p>

      <ul>
        {visible.map(({ purchase, number, isChecked }, index) => {
          const hasHeading = purchase.date !== visible[index - 1]?.purchase.date;
          const count = purchase.installments > 1 ? `${number}/${purchase.installments}` : "";
          const { card, text } = splitCardNote(purchase.note);
          // Sem marca, vale o verde (a segunda pessoa).
          const holder = people[card ?? 1];
          const note = [text, count].filter(Boolean).join(" · ");
          const label = CATEGORY_META[purchase.category].label;
          return (
            <li key={purchase.id}>
              {hasHeading && <h3 className="eyebrow pt-3.5 pb-1">{dayLabel(purchase.date)}</h3>}
              <div className="flex items-center gap-3 border-b border-line">
                <ToggleCheck
                  checked={isChecked}
                  checkedClassName={card === 0 ? "border-transparent bg-partner" : undefined}
                  onClick={() => void toggle(purchase.id)}
                  aria-label={`Conferida na fatura: ${label}, ${formatCurrencyBRL(purchase.amount)}${isChecked ? `, cartão de ${holder}` : ""}`}
                />
                <button
                  type="button"
                  onClick={() => onEdit(purchase.id)}
                  className="flex min-h-12 min-w-0 flex-1 cursor-pointer items-center justify-between gap-3 py-2 text-left hover:bg-ink/5"
                >
                  <span className="flex min-w-0 flex-wrap items-center gap-x-2.5">
                    <span aria-hidden className={cn("h-2 w-2 flex-none rounded-[2px]", CATEGORY_META[purchase.category].dot)} />
                    <span className="text-[14px] font-semibold text-ink">{label}</span>
                    {note && <span className="text-[12px] text-faint">{note}</span>}
                  </span>
                  <strong className="money whitespace-nowrap text-[14px] text-ink">{formatCurrencyBRL(purchase.amount)}</strong>
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      {filtered.length > VISIBLE_LIMIT && (
        <Button variant="outline" size="sm" onClick={() => setIsExpanded(!isExpanded)} className="self-center">
          {isExpanded ? "Mostrar menos" : `Ver as outras ${filtered.length - VISIBLE_LIMIT} compras`}
        </Button>
      )}
    </Card>
  );
});
