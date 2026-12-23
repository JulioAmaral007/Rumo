"use client";

import { memo, useState } from "react";
import { Receipt } from "lucide-react";
import { toast } from "sonner";

import { cyclePurchaseCheckAction } from "@/actions/house.actions";
import { Card } from "@/components/ui/card";
import { CardTitle } from "@/components/ui/card-title";
import { ToggleCheck } from "@/components/ui/toggle-check";
import { splitCardNote } from "@/lib/house-card";
import { dayLabel } from "@/lib/month";
import { cn, formatCurrencyBRL, round2 } from "@/lib/utils";
import { PURCHASE_CATEGORIES } from "@/schemas/house.schema";
import { sumItems, type CardTotals, type InvoiceItem } from "@/services/house-summary.service";
import type { PurchaseCategory } from "@/types/house";
import type { MonthKey } from "@/types/month";

import { CATEGORY_META, PERSON_COLORS } from "./category";

interface PurchasesCardProps {
  month: MonthKey;
  items: InvoiceItem[];
  /** Quanto da fatura caiu em cada cartão, pela cor do check. */
  cards: CardTotals;
  people: [string, string];
  onEdit: (id: string) => void;
  className?: string;
}

/**
 * As compras da fatura, por dia: filtro por categoria e conferência. Aparecem todas (pedido do dono) e a lista rola: ao
 * lado das metas, a altura é a delas, não a da lista.
 */
export const PurchasesCard = memo(function PurchasesCard({ month, items, cards, people, onEdit, className }: PurchasesCardProps) {
  const [filter, setFilter] = useState<PurchaseCategory | "all">("all");
  const filtered = filter === "all" ? items : items.filter((item) => item.purchase.category === filter);
  const checkedCount = items.filter((item) => item.isChecked).length;
  const filters = [
    { key: "all" as const, label: "Todas", count: items.length },
    ...PURCHASE_CATEGORIES.map((key) => ({
      key,
      label: CATEGORY_META[key].plural,
      count: items.filter((item) => item.purchase.category === key).length,
    })).filter((option) => option.count > 0 || option.key === filter),
  ];
  // A soma do dia é a do que o filtro mostra.
  const sumOfDay = (date: string) => round2(sumItems(filtered.filter((item) => item.purchase.date === date)));

  async function toggle(id: string) {
    const result = await cyclePurchaseCheckAction(id, month);
    if (result.error) toast.error(result.error);
  }

  return (
    <Card className={cn("lg:min-h-[32rem] lg:[contain:size]", className)}>
      <div className="flex h-full flex-col gap-4">
        <CardTitle
          icon={Receipt}
          title={
            items.length === 0
              ? "Nenhuma compra nesta fatura"
              : `${checkedCount} de ${items.length} ${items.length === 1 ? "compra conferida" : "compras conferidas"}`
          }
          subtitle="Marque as que já bateu com a fatura."
        />

        {items.length > 0 && (
          <>
            <div role="group" aria-label="Filtrar por categoria" className="flex flex-wrap gap-2">
              {filters.map((option) => (
                <button
                  key={option.key}
                  type="button"
                  aria-pressed={filter === option.key}
                  onClick={() => setFilter(option.key)}
                  className={cn(
                    "min-h-11 cursor-pointer rounded-full px-4 text-[14px] font-semibold transition-colors",
                    filter === option.key ? "bg-ink text-on-ink" : "bg-sunken text-muted hover:bg-raised"
                  )}
                >
                  {option.label}, {option.count}
                </button>
              ))}
            </div>

            {/* A soma de cada cartão: é o que confere a fatura de cada um (pedido do dono, 2026-12-20). */}
            <div className="rounded-[18px] bg-sunken px-4 py-3">
              <ul aria-label="Total de cada cartão" className="flex flex-wrap gap-x-5 gap-y-1.5 text-[13px] text-muted">
                {([0, 1] as const).map((person) => (
                  <li key={person} className="flex items-center gap-2">
                    <span aria-hidden className={cn("h-2.5 w-2.5 flex-none rounded-full", PERSON_COLORS[person])} />
                    Cartão de {people[person]}
                    <strong className="money text-ink">{formatCurrencyBRL(cards.byCard[person])}</strong>
                  </li>
                ))}
                {cards.uncheckedCount > 0 && (
                  <li className="flex items-center gap-2">
                    <span aria-hidden className="h-2.5 w-2.5 flex-none rounded-full ring-1 ring-faint ring-inset" />
                    Sem conferir <strong className="money text-ink">{formatCurrencyBRL(cards.unchecked)}</strong>
                  </li>
                )}
              </ul>
              <p className="mt-1.5 text-[12.5px] text-muted">
                Toque no check para mudar a cor: verde é o cartão de {people[1]}, rosa o de {people[0]}.
              </p>
            </div>
          </>
        )}

        {items.length > 0 && filtered.length === 0 && <p className="py-4 text-center text-[13px] text-muted">Nenhuma compra aqui.</p>}

        {/* Empilhado (celular e tablet) a lista tem um teto; na linha das metas ela ocupa o que sobra do card. */}
        <ul className="scroll-pill -mr-2 max-h-[30rem] min-h-0 overflow-y-auto pr-2 lg:max-h-none lg:flex-1">
          {filtered.map(({ purchase, number, isChecked }, index) => {
            const hasHeading = purchase.date !== filtered[index - 1]?.purchase.date;
            const count = purchase.installments > 1 ? `${number}/${purchase.installments}` : "";
            const { card, text } = splitCardNote(purchase.note);
            // Sem marca, vale o verde (a segunda pessoa).
            const holder = people[card ?? 1];
            const note = [text, count].filter(Boolean).join(" · ");
            const { label, dot } = CATEGORY_META[purchase.category];
            return (
              <li key={purchase.id}>
                {hasHeading && (
                  <h3 className="flex justify-between gap-3 pt-3.5 pb-1.5 text-[13px] font-semibold text-muted">
                    <span>{dayLabel(purchase.date)}</span>
                    <span className="money">{formatCurrencyBRL(sumOfDay(purchase.date))}</span>
                  </h3>
                )}
                <div className="flex items-center gap-3 border-t border-line">
                  <ToggleCheck
                    checked={isChecked}
                    checkedClassName={card === 0 ? "border-transparent bg-partner" : undefined}
                    onClick={() => void toggle(purchase.id)}
                    aria-label={`Conferida na fatura: ${label}, ${formatCurrencyBRL(purchase.amount)}${isChecked ? `, cartão de ${holder}` : ""}`}
                  />
                  <button
                    type="button"
                    onClick={() => onEdit(purchase.id)}
                    className="flex min-h-[46px] min-w-0 flex-1 cursor-pointer items-center justify-between gap-3 py-2 text-left hover:bg-ink/5"
                  >
                    <span className="flex min-w-0 flex-wrap items-center gap-x-2.5">
                      <span aria-hidden className={cn("h-2.5 w-2.5 flex-none rounded-[3px]", dot)} />
                      <span className="text-[15px] font-medium text-ink">{label}</span>
                      {note && <span className="text-[12.5px] text-muted">{note}</span>}
                    </span>
                    <strong className="money text-[15px] whitespace-nowrap text-ink">{formatCurrencyBRL(purchase.amount)}</strong>
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </Card>
  );
});
