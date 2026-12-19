"use client";

import { Plus } from "lucide-react";

import { splitCardNote } from "@/lib/house-card";
import { dayLabel } from "@/lib/month";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import type { ParsedReceipt } from "@/schemas/house.schema";
import type { LinkCandidate } from "@/services/receipt-metrics.service";

import { CATEGORY_META } from "./category";

/** A escolha de lançar a nota como uma compra nova, em vez de ligar a uma já lançada. */
export const NEW_PURCHASE = "new";

interface ReceiptLinkChoiceProps {
  candidates: LinkCandidate[];
  /** A nota como está na conferência: valem a data e o total. */
  receipt: Pick<ParsedReceipt, "date" | "total">;
  /** O id da compra escolhida, `NEW_PURCHASE` ou `null` enquanto a pessoa não escolheu. */
  value: string | null;
  onChange: (value: string) => void;
}

const OPTION_CLASS =
  "flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-[14px] px-3.5 py-2.5 text-left text-[14px] text-ink ring-1 ring-inset transition-[background-color,box-shadow]";
const optionState = (isChosen: boolean) => (isChosen ? "bg-lime-soft ring-2 ring-ink" : "bg-surface ring-line hover:bg-raised");

/**
 * "Essa compra já está na fatura?": as compras parecidas lançadas à mão (`findLinkCandidates`) e "é outra compra". Ligar
 * à certa evita contar o mercado duas vezes, por isso, sem uma idêntica, a pessoa escolhe antes de lançar.
 */
export function ReceiptLinkChoice({ candidates, receipt, value, onChange }: ReceiptLinkChoiceProps) {
  const chosen = candidates.find((candidate) => candidate.purchase.id === value);

  return (
    <div className="flex flex-col gap-2">
      <p id="receipt-link-choice" className="eyebrow">
        Essa compra já está na fatura?
      </p>
      <div role="radiogroup" aria-labelledby="receipt-link-choice" className="flex flex-col gap-1.5">
        {candidates.map(({ purchase }) => {
          const { label, icon: Icon, tone } = CATEGORY_META[purchase.category];
          const description = splitCardNote(purchase.note).text;
          const isChosen = value === purchase.id;
          return (
            <button
              key={purchase.id}
              type="button"
              role="radio"
              aria-checked={isChosen}
              onClick={() => onChange(purchase.id)}
              className={cn(OPTION_CLASS, optionState(isChosen))}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <Icon className={cn("h-4 w-4 flex-none", tone)} strokeWidth={1.8} aria-hidden />
                <span className="min-w-0">
                  <span className="block font-medium">
                    {label} · {dayLabel(purchase.date)}
                  </span>
                  {description && <span className="block truncate text-[12px] text-faint">{description}</span>}
                </span>
              </span>
              <span className="money flex-none font-semibold">{formatCurrencyBRL(purchase.amount)}</span>
            </button>
          );
        })}
        <button
          type="button"
          role="radio"
          aria-checked={value === NEW_PURCHASE}
          onClick={() => onChange(NEW_PURCHASE)}
          className={cn(OPTION_CLASS, optionState(value === NEW_PURCHASE))}
        >
          <span className="flex items-center gap-2.5 font-medium">
            <Plus className="h-4 w-4 flex-none" strokeWidth={1.8} aria-hidden />
            Não, é outra compra
          </span>
        </button>
      </div>

      <p className="text-[12px] leading-relaxed text-muted" aria-live="polite">
        {chosen
          ? chosen.isExact
            ? "Mesmo dia e mesmo valor da nota: a nota fica ligada a ela, sem criar outra."
            : `A nota fica ligada a ela, e a compra passa a ter o valor e a data da nota: ${formatCurrencyBRL(receipt.total)} em ${dayLabel(receipt.date)}.`
          : value === NEW_PURCHASE
            ? "Entra uma compra nova na fatura, com o total da nota."
            : "Escolha uma opção antes de lançar."}
      </p>
    </div>
  );
}
