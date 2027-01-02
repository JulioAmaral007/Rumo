"use client";

import { memo, useState } from "react";
import { ChevronDown, ReceiptText, Search } from "lucide-react";

import { Card } from "@/components/ui/card";
import { CardTitle } from "@/components/ui/card-title";
import { Input } from "@/components/ui/input";
import { dayMonthLabel } from "@/lib/month";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import { matchesQuery } from "@/services/offers.service";
import type { HouseReceipt } from "@/types/house";

import { ReceiptItems } from "./receipt-items";

interface BoughtCardProps {
  /** As notas do período, da mais antiga para a mais nova. */
  receipts: HouseReceipt[];
  /** Se os cards de preço já têm o que mostrar. */
  hasPriceCards: boolean;
  className?: string;
}

/** Cada nota lida, para conferir o que foi comprado; a procura diz quanto cada produto custou e onde. */
export const BoughtCard = memo(function BoughtCard({ receipts, hasPriceCards, className }: BoughtCardProps) {
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  const newest = [...receipts].reverse();
  const found = query.trim()
    ? newest.flatMap((receipt) =>
        receipt.items.filter((item) => matchesQuery(item.name, query)).map((item, index) => ({ receipt, item, index }))
      )
    : null;

  return (
    <Card className={cn("flex flex-col gap-4", className)}>
      <CardTitle icon={ReceiptText} title="Suas compras, nota a nota" subtitle="Toque numa nota para ver os produtos." />

      <Input
        type="search"
        icon={Search}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Quanto paguei em...?"
        aria-label="Procurar produto nas suas notas"
      />

      <div className="scroll-pill max-h-[32rem] overflow-y-auto pr-3">
        {found ? (
          <ul className="flex flex-col divide-y divide-line">
            {found.length === 0 && <li className="py-6 text-center text-[13px] text-muted">Nenhum produto com esse nome.</li>}
            {found.map(({ receipt, item, index }) => (
              <li key={`${receipt.id}-${item.code}-${index}`} className="flex items-start justify-between gap-3 py-2.5 text-[12.5px]">
                <span className="min-w-0">
                  <span className="block truncate text-ink">{item.name}</span>
                  <span className="text-[12px] text-faint">
                    {dayMonthLabel(receipt.date)} · {receipt.storeName}
                  </span>
                </span>
                <span className="money flex-none font-semibold text-ink">
                  {formatCurrencyBRL(item.unitPrice)}
                  <span className="text-[12px] font-normal text-faint">/{item.unit}</span>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <ul className="flex flex-col divide-y divide-line">
            {receipts.length === 0 && <li className="py-6 text-center text-[13px] text-muted">Nenhuma nota nesse período.</li>}
            {newest.map((receipt) => {
              const isOpen = openId === receipt.id;
              return (
                <li key={receipt.id} className="flex flex-col gap-2 py-1">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenId(isOpen ? null : receipt.id)}
                    className="flex min-h-11 cursor-pointer items-center justify-between gap-3 py-2 text-left text-[12.5px]"
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-semibold text-ink">{receipt.storeName}</span>
                      <span className="text-[12px] text-faint">
                        {dayMonthLabel(receipt.date)} · {receipt.items.length} {receipt.items.length === 1 ? "item" : "itens"}
                      </span>
                    </span>
                    <span className="flex flex-none items-center gap-2">
                      <span className="money text-[13.5px] font-semibold text-ink">{formatCurrencyBRL(receipt.total)}</span>
                      <ChevronDown className={cn("h-4 w-4 text-faint transition-transform", isOpen && "rotate-180")} aria-hidden />
                    </span>
                  </button>
                  {isOpen && <ReceiptItems items={receipt.items} />}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {!hasPriceCards && receipts.length > 0 && (
        <p className="text-[12px] text-faint">
          Quando o mesmo produto aparecer em duas notas, a comparação dos seus preços aparece nesta aba.
        </p>
      )}
    </Card>
  );
});
