"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";

import { addPurchaseAction, deletePurchaseAction, updatePurchaseAction } from "@/actions/house.actions";
import { FormField } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { confirmAction } from "@/components/ui/confirm-dialog";
import { CurrencyInput } from "@/components/ui/currency-input";
import { DatePicker } from "@/components/ui/date-picker";
import { Input } from "@/components/ui/input";
import { joinCardNote, splitCardNote, MAX_NOTE_TEXT, type CardHolder } from "@/lib/house-card";
import { monthName } from "@/lib/month";
import { cn, parseCurrencyInput } from "@/lib/utils";
import { getInvoiceMonth } from "@/services/house-summary.service";
import type { HousePurchase, HouseSettings, PurchaseCategory } from "@/types/house";
import type { MonthKey } from "@/types/month";

import { CardChoice } from "./card-choice";
import { CategoryPicker } from "./category-picker";

interface PurchaseFormProps {
  today: string;
  /** A fatura na tela, para avisar quando a compra cai em outra. */
  month: MonthKey;
  /** As duas pessoas da casa, para dizer de quem é o cartão da compra nova. */
  people: HouseSettings["people"];
  /** Presente ao editar. */
  purchase?: HousePurchase;
  onDone?: () => void;
  /** Prefixo dos ids: o lançamento rápido e a janela podem estar na tela juntos. */
  idPrefix: string;
  className?: string;
  /** O card de lançamento rápido: descrição só em Parcela e Outros, e o valor grande em cima. */
  isQuick?: boolean;
  /** Com `onCategoryChange`, a categoria é de quem usa o formulário (o mapa da casa também a escolhe). */
  category?: PurchaseCategory;
  onCategoryChange?: (category: PurchaseCategory) => void;
}

/** Lançar ou editar uma compra no cartão da casa. */
export function PurchaseForm({
  today,
  month,
  people,
  purchase,
  onDone,
  idPrefix,
  className,
  isQuick = false,
  category: givenCategory,
  onCategoryChange,
}: PurchaseFormProps) {
  const [value, setValue] = useState(() => (purchase ? String(Math.round(purchase.amount * 100)) : ""));
  const saved = purchase ? splitCardNote(purchase.note) : null;
  const [ownCategory, setOwnCategory] = useState<PurchaseCategory>(purchase?.category ?? "market");
  const category = givenCategory ?? ownCategory;
  const setCategory = onCategoryChange ?? setOwnCategory;
  const [date, setDate] = useState(purchase?.date ?? today);
  const [note, setNote] = useState(saved?.text ?? "");
  // Só na compra nova: numa compra lançada, quem pagou é a cor do check na lista.
  const [card, setCard] = useState<CardHolder | null>(null);
  const [installments, setInstallments] = useState(String(purchase?.installments ?? 1));
  const [error, setError] = useState<string | undefined>();
  const [isSaving, setIsSaving] = useState(false);
  // No lançamento rápido a descrição só aparece onde a categoria não diz o que foi comprado.
  const hasNote = !isQuick || category === "installment" || category === "other";

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const input = {
      date,
      category,
      amount: parseCurrencyInput(value),
      // Trocar de categoria esconde o campo: o que foi digitado nele não vai junto.
      note: joinCardNote(saved?.card ?? null, hasNote ? note : ""),
      installments: category === "installment" ? Number(installments) : 1,
    };
    setIsSaving(true);
    const result = purchase ? await updatePurchaseAction(purchase.id, input) : await addPurchaseAction({ ...input, card });
    setIsSaving(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    setError(undefined);
    const invoiceMonth = getInvoiceMonth(date);
    if (!purchase) {
      setValue("");
      setNote("");
      setCard(null);
      if (invoiceMonth !== month) toast.success(`Entrou na fatura de ${monthName(invoiceMonth)}.`);
    }
    onDone?.();
  }

  async function handleDelete() {
    if (!purchase) return;
    const confirmed = await confirmAction({
      title: "Excluir esta compra?",
      description: purchase.installments > 1 ? "Ela sai de todas as faturas." : "Ela sai da fatura.",
      confirmLabel: "Excluir",
      tone: "danger",
    });
    if (!confirmed) return;
    const result = await deletePurchaseAction(purchase.id);
    if (result.error) toast.error(result.error);
    else onDone?.();
  }

  const amountField = (
    <FormField label="Valor" htmlFor={`${idPrefix}-amount`} error={error}>
      <CurrencyInput
        id={`${idPrefix}-amount`}
        value={value}
        onValueChange={setValue}
        className={isQuick ? "money text-[26px] font-bold" : "money font-semibold"}
        wrapperClassName={isQuick ? "h-14 rounded-[18px] px-5" : undefined}
      />
    </FormField>
  );
  const dateField = (
    <FormField label="Data" htmlFor={`${idPrefix}-date`}>
      <DatePicker id={`${idPrefix}-date`} value={date} onChange={setDate} />
    </FormField>
  );
  const categoryPicker = <CategoryPicker value={category} onChange={setCategory} idPrefix={idPrefix} isQuick={isQuick} />;
  const cardChoice = !purchase && <CardChoice people={people} value={card} onChange={setCard} idPrefix={idPrefix} isOnLime={isQuick} />;

  return (
    <form
      onSubmit={(event) => void handleSubmit(event)}
      noValidate
      aria-label={purchase ? "Editar compra" : "Lançar compra"}
      className={cn("flex flex-col", isQuick ? "gap-2.5" : "gap-3", className)}
    >
      {isQuick ? (
        // No card: o valor grande sozinho em cima, as categorias, e data e cartão lado a lado.
        <>
          {amountField}
          {categoryPicker}
          <div className="grid grid-cols-1 gap-3 @[20rem]:grid-cols-2">
            {dateField}
            {cardChoice}
          </div>
        </>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 @md:grid-cols-2">
            {amountField}
            {dateField}
          </div>
          {categoryPicker}
          {cardChoice}
        </>
      )}

      {hasNote && (
        <div className={cn("grid grid-cols-1 gap-3", category === "installment" && "@[20rem]:grid-cols-2")}>
          {hasNote && (
            <FormField label="Descrição (opcional)" htmlFor={`${idPrefix}-note`}>
              <Input id={`${idPrefix}-note`} value={note} maxLength={MAX_NOTE_TEXT} autoComplete="off" onChange={(event) => setNote(event.target.value)} />
            </FormField>
          )}
          {category === "installment" && (
            <FormField label={isQuick ? "Faturas, com esta" : "Faturas que faltam, com esta"} htmlFor={`${idPrefix}-installments`}>
              <Input
                id={`${idPrefix}-installments`}
                inputMode="numeric"
                value={installments}
                onChange={(event) => setInstallments(event.target.value.replace(/\D/g, ""))}
              />
            </FormField>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2.5">
        {purchase && (
          <Button variant="danger" onClick={() => void handleDelete()} className="mr-auto">
            <Trash2 className="h-4 w-4" aria-hidden /> Excluir
          </Button>
        )}
        <Button
          type="submit"
          variant={isQuick ? "ink" : "primary"}
          disabled={isSaving}
          className={isQuick ? "h-[52px] w-full rounded-[18px] text-[16px] font-bold" : "max-sm:w-full"}
        >
          {purchase ? "Salvar compra" : "Lançar compra"}
        </Button>
      </div>
    </form>
  );
}
