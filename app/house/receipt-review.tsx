"use client";

import { useState } from "react";
import { TriangleAlert } from "lucide-react";
import { toast } from "sonner";

import { addReceiptAction } from "@/actions/house.actions";
import { Button } from "@/components/ui/button";
import { SegmentedControl } from "@/components/ui/segmented-control";
import type { CardHolder } from "@/lib/house-card";
import { dayLabel, monthName } from "@/lib/month";
import { formatCurrencyBRL, parseCurrencyInput } from "@/lib/utils";
import { getInvoiceMonth } from "@/services/house-summary.service";
import { findLinkCandidates, findReceiptByKey } from "@/services/receipt-metrics.service";
import { finishReceipt, getItemsTotal, getTotalGap, isValidAccessKey, type ReceiptDraft } from "@/services/receipt-photo.service";
import type { House } from "@/types/house";

import { CardChoice } from "./card-choice";
import { ReceiptFields } from "./receipt-fields";
import { ReceiptItemEditor } from "./receipt-item-editor";
import { NEW_PURCHASE, ReceiptLinkChoice } from "./receipt-link-choice";

type Category = "market" | "meat";

const CATEGORY_OPTIONS = [
  { value: "market", label: "Mercado" },
  { value: "meat", label: "Carne" },
] as const;

interface ReceiptReviewProps {
  house: House;
  today: string;
  initialDraft: ReceiptDraft;
  /** Quantas leituras com IA do dia já foram, contando esta. */
  usage: { used: number; limit: number };
  /** Volta para tirar outra foto. */
  onBack: () => void;
  onDone: () => void;
}

/**
 * A conferência da nota lida pela IA: a leitura pode errar em nota amassada ou apagada, então tudo é editável antes de
 * lançar. Depois, se a compra já está na fatura, o tipo e de quem é o cartão.
 */
export function ReceiptReview({ house, today, initialDraft, usage, onBack, onDone }: ReceiptReviewProps) {
  const [draft, setDraft] = useState(initialDraft);
  const [totalDigits, setTotalDigits] = useState(() => String(Math.round(initialDraft.total * 100)));
  const [category, setCategory] = useState<Category>("market");
  const [choice, setChoice] = useState<string | null>(null);
  const [card, setCard] = useState<CardHolder | null>(null);
  const [error, setError] = useState<string | undefined>();
  const [isSaving, setIsSaving] = useState(false);

  const current: ReceiptDraft = { ...draft, total: parseCurrencyInput(totalDigits) };
  const unsureCount = current.items.filter((item) => item.unsure).length;
  const gap = getTotalGap(current);
  const alreadyRead = isValidAccessKey(current.accessKey) ? findReceiptByKey(house.receipts, current.accessKey) : undefined;
  const candidates = alreadyRead || !(current.total > 0) ? [] : findLinkCandidates(house, current);
  // Mesmo dia e valor já vem escolhida; sem nenhuma parecida, é compra nova. No meio disso, a pessoa escolhe. Uma
  // escolha que deixou de ser candidata (a data ou o total mudou) volta a valer a regra.
  const kept = choice === NEW_PURCHASE || candidates.some((candidate) => candidate.purchase.id === choice) ? choice : null;
  const picked =
    kept ?? candidates.find((candidate) => candidate.isExact)?.purchase.id ?? (candidates.length === 0 ? NEW_PURCHASE : null);
  const isNew = picked === NEW_PURCHASE;
  const count = current.items.length;

  async function save() {
    if (picked === null) return;
    const finished = finishReceipt(current, today);
    if (!finished.receipt) {
      setError(finished.error);
      return;
    }
    setError(undefined);
    setIsSaving(true);
    const result = await addReceiptAction({
      receipt: finished.receipt,
      category,
      purchaseId: isNew ? null : picked,
      card: isNew ? card : null,
    });
    setIsSaving(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    toast.success(`Nota lançada: ${count} ${count === 1 ? "item" : "itens"}`);
    onDone();
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <p className="money display text-[33px] leading-none text-ink">{formatCurrencyBRL(current.total)}</p>
        <p className="text-[12.5px] text-muted">
          {count} {count === 1 ? "item" : "itens"} · entra na fatura de {monthName(getInvoiceMonth(current.date))} · leitura{" "}
          {usage.used} de {usage.limit} hoje
        </p>
      </div>

      <p className="flex items-start gap-2 rounded-[16px] bg-sunken px-4 py-3.5 text-[12.5px] leading-relaxed text-muted">
        <TriangleAlert className="mt-0.5 h-4 w-4 flex-none text-bad" aria-hidden />
        <span>
          A IA pode errar em nota amassada ou apagada. Compare com o papel e corrija o que precisar.
          {unsureCount > 0 && (
            <strong className="font-semibold text-ink">
              {" "}
              {unsureCount === 1 ? "1 linha está marcada" : `${unsureCount} linhas estão marcadas`} para conferir.
            </strong>
          )}
        </span>
      </p>

      <ReceiptFields
        draft={draft}
        totalDigits={totalDigits}
        onDraftChange={(change) => setDraft((previous) => ({ ...previous, ...change }))}
        onTotalChange={setTotalDigits}
      />

      <div className="flex flex-col gap-2">
        <p className="eyebrow">Itens</p>
        <ReceiptItemEditor items={draft.items} onChange={(items) => setDraft((previous) => ({ ...previous, items }))} />
        <p className="text-[12px] leading-relaxed text-muted" aria-live="polite">
          Os itens somam <span className="money font-semibold text-ink">{formatCurrencyBRL(getItemsTotal(current.items))}</span>
          {gap !== 0 &&
            (gap > 0
              ? `, ${formatCurrencyBRL(gap)} a mais que o total pago: pode ser desconto da nota, ou um item lido errado.`
              : `, ${formatCurrencyBRL(-gap)} a menos que o total pago: confira se faltou algum item.`)}
        </p>
      </div>

      {alreadyRead ? (
        <p role="alert" className="rounded-[16px] bg-sunken px-4 py-3.5 text-[12.5px] text-bad">
          Essa nota, de {dayLabel(alreadyRead.date)}, já foi lançada. Ela não entra duas vezes.
        </p>
      ) : (
        <>
          {candidates.length > 0 && (
            <ReceiptLinkChoice candidates={candidates} receipt={current} value={picked} onChange={setChoice} />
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
        <p role="alert" className="text-[12.5px] text-bad">
          {error}
        </p>
      )}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
        <Button variant="outline" onClick={onBack} disabled={isSaving}>
          Tirar outra foto
        </Button>
        <Button onClick={() => void save()} disabled={isSaving || alreadyRead !== undefined || picked === null}>
          {isSaving ? "Lançando…" : "Lançar nota"}
        </Button>
      </div>
    </div>
  );
}
