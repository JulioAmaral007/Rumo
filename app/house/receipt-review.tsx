"use client";

import { useState } from "react";
import { toast } from "sonner";

import { addReceiptAction } from "@/actions/house.actions";
import { Button } from "@/components/ui/button";
import { SegmentedControl } from "@/components/ui/segmented-control";
import type { CardHolder } from "@/lib/house-card";
import { dayLabel, monthName } from "@/lib/month";
import { formatCurrencyBRL } from "@/lib/utils";
import type { ParsedReceipt } from "@/schemas/house.schema";
import { getInvoiceMonth } from "@/services/house-summary.service";
import { findLinkCandidates, findReceiptByKey } from "@/services/receipt-metrics.service";
import type { House } from "@/types/house";

import { CardChoice } from "./card-choice";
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
          {isNew && <CardChoice people={house.settings.people} value={card} onChange={setCard} idPrefix="receipt" hasHint />}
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
