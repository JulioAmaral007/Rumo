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
import { joinCardNote, splitCardNote, MAX_NOTE_TEXT } from "@/lib/house-card";
import { monthName } from "@/lib/month";
import { cn, parseCurrencyInput } from "@/lib/utils";
import { PURCHASE_CATEGORIES } from "@/schemas/house.schema";
import { getInvoiceMonth } from "@/services/house-summary.service";
import type { HousePurchase } from "@/types/house";
import type { MonthKey } from "@/types/month";

import { CATEGORY_META } from "./category";

interface PurchaseFormProps {
  today: string;
  /** A fatura na tela, para avisar quando a compra cai em outra. */
  month: MonthKey;
  /** Presente ao editar. */
  purchase?: HousePurchase;
  onDone?: () => void;
  /** Prefixo dos ids: o lançamento rápido e a janela podem estar na tela juntos. */
  idPrefix: string;
  className?: string;
}

/** Lançar ou editar uma compra no cartão da casa. */
export function PurchaseForm({ today, month, purchase, onDone, idPrefix, className }: PurchaseFormProps) {
  const [value, setValue] = useState(() => (purchase ? String(Math.round(purchase.amount * 100)) : ""));
  const saved = purchase ? splitCardNote(purchase.note) : null;
  const [category, setCategory] = useState(purchase?.category ?? "market");
  const [date, setDate] = useState(purchase?.date ?? today);
  const [note, setNote] = useState(saved?.text ?? "");
  const [installments, setInstallments] = useState(String(purchase?.installments ?? 1));
  const [error, setError] = useState<string | undefined>();
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const input = {
      date,
      category,
      amount: parseCurrencyInput(value),
      note: joinCardNote(saved?.card ?? null, note),
      installments: category === "installment" ? Number(installments) : 1,
    };
    setIsSaving(true);
    const result = purchase ? await updatePurchaseAction(purchase.id, input) : await addPurchaseAction(input);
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

  return (
    <form
      onSubmit={(event) => void handleSubmit(event)}
      noValidate
      aria-label={purchase ? "Editar compra" : "Lançar compra"}
      className={cn("flex flex-col gap-3", className)}
    >
      <div className="grid grid-cols-1 gap-3 @md:grid-cols-2">
        <FormField label="Valor" htmlFor={`${idPrefix}-amount`} error={error}>
          <CurrencyInput id={`${idPrefix}-amount`} value={value} onValueChange={setValue} className="money font-semibold" />
        </FormField>
        <FormField label="Data" htmlFor={`${idPrefix}-date`}>
          <DatePicker id={`${idPrefix}-date`} value={date} onChange={setDate} />
        </FormField>
      </div>

      <div role="radiogroup" aria-label="Categoria" className="grid grid-cols-2 gap-1.5 @md:grid-cols-4">
        {PURCHASE_CATEGORIES.map((key) => (
          <button
            key={key}
            type="button"
            role="radio"
            aria-checked={category === key}
            onClick={() => setCategory(key)}
            className={cn(
              "flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-[14px] text-[14px] font-semibold text-ink ring-1 ring-inset transition-[background-color,box-shadow]",
              category === key ? "bg-lime-soft ring-2 ring-ink" : "bg-surface ring-line hover:bg-raised"
            )}
          >
            <span aria-hidden className={cn("h-2 w-2 rounded-[2px]", CATEGORY_META[key].dot)} />
            {CATEGORY_META[key].label}
          </button>
        ))}
      </div>

      <div className={cn("grid grid-cols-1 gap-3", category === "installment" && "@md:grid-cols-2")}>
        <FormField label="Descrição (opcional)" htmlFor={`${idPrefix}-note`}>
          <Input id={`${idPrefix}-note`} value={note} maxLength={MAX_NOTE_TEXT} autoComplete="off" onChange={(event) => setNote(event.target.value)} />
        </FormField>
        {category === "installment" && (
          <FormField label="Faturas que faltam, com esta" htmlFor={`${idPrefix}-installments`}>
            <Input
              id={`${idPrefix}-installments`}
              inputMode="numeric"
              value={installments}
              onChange={(event) => setInstallments(event.target.value.replace(/\D/g, ""))}
            />
          </FormField>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2.5">
        {purchase && (
          <Button variant="danger" onClick={() => void handleDelete()} className="mr-auto">
            <Trash2 className="h-4 w-4" aria-hidden /> Excluir
          </Button>
        )}
        <Button type="submit" disabled={isSaving} className="max-sm:w-full">
          {purchase ? "Salvar compra" : "Lançar compra"}
        </Button>
      </div>
    </form>
  );
}
