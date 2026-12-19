"use client";

import { useState } from "react";
import { toast } from "sonner";

import { addReceiptAction } from "@/actions/house.actions";
import { Button } from "@/components/ui/button";
import { SegmentedControl } from "@/components/ui/segmented-control";
import type { CardHolder } from "@/lib/house-card";
import { dayLabel, monthName } from "@/lib/month";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import type { ParsedReceipt } from "@/schemas/house.schema";
import { getInvoiceMonth } from "@/services/house-summary.service";
import { findLinkCandidates, findReceiptByKey } from "@/services/receipt-metrics.service";
import type { House } from "@/types/house";

import { PERSON_COLORS } from "./category";
import { ReceiptItems } from "./receipt-items";
import { NEW_PURCHASE, ReceiptLinkChoice } from "./receipt-link-choice";

type Category = "market" | "meat";

const CATEGORY_OPTIONS = [
  { value: "market", label: "Mercado" },
  { value: "meat", label: "Carne" },
] as const;

interface ReceiptReviewProps {
  house: House;
  receipt: ParsedReceipt;
  /** Volta para ler outra nota. */
  onBack: () => void;
  onDone: () => void;
}

/** A nota lida, para conferir: os itens, se a compra já está na fatura e o botão de lançar. */
export function ReceiptReview({ house, receipt, onBack, onDone }: ReceiptReviewProps) {
  const [category, setCategory] = useState<Category>("market");
  const [choice, setChoice] = useState<string | null>(null);
  const [card, setCard] = useState<CardHolder | null>(null);
  const [error, setError] = useState<string | undefined>();
  const [isSaving, setIsSaving] = useState(false);

  const alreadyRead = findReceiptByKey(house.receipts, receipt.accessKey);
  const candidates = alreadyRead ? [] : findLinkCandidates(house, receipt);
  // Mesmo dia e valor já vem escolhida; sem nenhuma parecida, é compra nova. No meio disso, a pessoa escolhe.
  const picked =
    choice ?? candidates.find((candidate) => candidate.isExact)?.purchase.id ?? (candidates.length === 0 ? NEW_PURCHASE : null);
  const isNew = picked === NEW_PURCHASE;

  async function save() {
    if (picked === null) return;
    setIsSaving(true);
    const result = await addReceiptAction({
      receipt,
      category,
      purchaseId: isNew ? null : picked,
      card: isNew ? card : null,
    });
    setIsSaving(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    toast.success(`Nota lançada: ${receipt.items.length} ${receipt.items.length === 1 ? "item" : "itens"}`);
    onDone();
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <p className="text-[20px] font-semibold text-ink">{receipt.storeName}</p>
        <p className="text-[13px] text-muted">
          {dayLabel(receipt.date)} · {receipt.items.length} {receipt.items.length === 1 ? "item" : "itens"} · entra na
          fatura de {monthName(getInvoiceMonth(receipt.date))}
        </p>
        <p className="money display text-[40px] leading-none text-ink">{formatCurrencyBRL(receipt.total)}</p>
      </div>

      <ReceiptItems items={receipt.items} />

      {alreadyRead ? (
        <p role="alert" className="rounded-[16px] bg-sunken px-4 py-3.5 text-[13px] text-bad">
          Essa nota, de {dayLabel(alreadyRead.date)}, já foi lançada. Ela não entra duas vezes.
        </p>
      ) : (
        <>
          {candidates.length > 0 && (
            <ReceiptLinkChoice candidates={candidates} receipt={receipt} value={picked} onChange={setChoice} />
          )}
          {isNew && (
            <div>
              <p className="eyebrow mb-1.5">Tipo da compra</p>
              <SegmentedControl
                aria-label="Tipo da compra"
                options={CATEGORY_OPTIONS}
                value={category}
                onChange={setCategory}
                stretch
              />
            </div>
          )}
          {isNew && <CardChoice people={house.settings.people} value={card} onChange={setCard} />}
        </>
      )}

      {error && (
        <p role="alert" className="text-[13px] text-bad">
          {error}
        </p>
      )}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
        <Button variant="outline" onClick={onBack} disabled={isSaving}>
          Ler outra nota
        </Button>
        <Button onClick={() => void save()} disabled={isSaving || alreadyRead !== undefined || picked === null}>
          {isSaving ? "Lançando…" : "Lançar nota"}
        </Button>
      </div>
    </div>
  );
}

interface CardChoiceProps {
  people: House["settings"]["people"];
  value: CardHolder | null;
  onChange: (value: CardHolder | null) => void;
}

/**
 * De quem é o cartão da compra nova: a mesma cor do check da lista de compras (Thais rosa, Julio verde). Opcional:
 * sem escolha o check fica vazio, e um toque de novo na escolhida desfaz.
 */
function CardChoice({ people, value, onChange }: CardChoiceProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <p id="receipt-card-choice" className="eyebrow">
        De quem é o cartão?
      </p>
      <div role="radiogroup" aria-labelledby="receipt-card-choice" className="grid grid-cols-2 gap-1.5">
        {people.map((name, index) => {
          const holder: CardHolder = index === 0 ? 0 : 1;
          const isChosen = value === holder;
          return (
            <button
              key={holder}
              type="button"
              role="radio"
              aria-checked={isChosen}
              onClick={() => onChange(isChosen ? null : holder)}
              className={cn(
                "flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-[14px] px-3 text-[14px] font-medium text-ink ring-1 ring-inset transition-[background-color,box-shadow]",
                isChosen ? "bg-lime-soft ring-2 ring-ink" : "bg-surface ring-line hover:bg-raised"
              )}
            >
              <span aria-hidden className={cn("h-3 w-3 flex-none rounded-full", PERSON_COLORS[holder])} />
              {name}
            </button>
          );
        })}
      </div>
      <p className="text-[12px] text-muted">
        {value === null ? "Sem escolher, o check fica vazio e dá para marcar depois na lista." : "A compra já entra conferida, com a cor desse cartão."}
      </p>
    </div>
  );
}
