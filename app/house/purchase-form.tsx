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
import { PURCHASE_CATEGORIES } from "@/schemas/house.schema";
import { getInvoiceMonth } from "@/services/house-summary.service";
import type { HousePurchase, HouseSettings } from "@/types/house";
import type { MonthKey } from "@/types/month";

import { CardChoice } from "./card-choice";
import { CATEGORY_META } from "./category";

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
  /** O card de lançamento rápido: descrição só em Parcela e Outros, e o formulário preenche a altura do card. */
  isQuick?: boolean;
}

/** Lançar ou editar uma compra no cartão da casa. */
export function PurchaseForm({ today, month, people, purchase, onDone, idPrefix, className, isQuick = false }: PurchaseFormProps) {
  const [value, setValue] = useState(() => (purchase ? String(Math.round(purchase.amount * 100)) : ""));
  const saved = purchase ? splitCardNote(purchase.note) : null;
  const [category, setCategory] = useState(purchase?.category ?? "market");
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

  return (
    <form
      onSubmit={(event) => void handleSubmit(event)}
      noValidate
      aria-label={purchase ? "Editar compra" : "Lançar compra"}
      className={cn("flex flex-col gap-3", isQuick && "flex-1", className)}
    >
      <div className="grid grid-cols-1 gap-3 @md:grid-cols-2">
        <FormField label="Valor" htmlFor={`${idPrefix}-amount`} error={error}>
          <CurrencyInput id={`${idPrefix}-amount`} value={value} onValueChange={setValue} className="money font-semibold" />
        </FormField>
        <FormField label="Data" htmlFor={`${idPrefix}-date`}>
          <DatePicker id={`${idPrefix}-date`} value={date} onChange={setDate} />
        </FormField>
      </div>

      <div
        role="radiogroup"
        aria-label="Categoria"
        // No card, duas em cima e três embaixo; na janela, uma coluna para cada.
        className={cn("gap-1.5", "grid", isQuick ? "grid-cols-6" : "grid-cols-2 @md:grid-cols-5")}
      >
        {PURCHASE_CATEGORIES.map((key) => {
          const { label, icon: Icon, tone } = CATEGORY_META[key];
          const isChosen = category === key;
          return (
            <button
              key={key}
              type="button"
              role="radio"
              aria-checked={isChosen}
              onClick={() => setCategory(key)}
              className={cn(
                "flex min-h-11 cursor-pointer items-center justify-center text-ink ring-1 ring-inset transition-[background-color,box-shadow]",
                isQuick ? "gap-1.5 rounded-full px-1.5 text-[13px] font-medium" : "gap-2 rounded-[14px] text-[14px] font-semibold",
                // Em seis colunas: as duas primeiras ocupam metade, as outras três um terço.
                isQuick && (key === "market" || key === "meat" ? "col-span-3" : "col-span-2"),
                // São cinco: na janela estreita a última ocupa a linha que sobraria pela metade.
                !isQuick && key === "other" && "col-span-2 @md:col-span-1",
                isChosen ? "bg-lime-soft ring-2 ring-ink" : "bg-surface ring-line hover:bg-raised",
                // No card verde, a escolhida é lima.
                isQuick && isChosen && "bg-lime text-on-lime ring-lime hover:bg-lime"
              )}
            >
              <Icon className={cn("h-4 w-4 flex-none", isQuick ? !isChosen && "text-lime" : tone)} strokeWidth={1.8} aria-hidden />
              {label}
            </button>
          );
        })}
      </div>

      {!purchase && <CardChoice people={people} value={card} onChange={setCard} idPrefix={idPrefix} isOnDeep={isQuick} />}

      {hasNote && (
        <div className={cn("grid grid-cols-1 gap-3", category === "installment" && "@md:grid-cols-2")}>
          {hasNote && (
            <FormField label="Descrição (opcional)" htmlFor={`${idPrefix}-note`}>
              <Input id={`${idPrefix}-note`} value={note} maxLength={MAX_NOTE_TEXT} autoComplete="off" onChange={(event) => setNote(event.target.value)} />
            </FormField>
          )}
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
      )}

      <div className={cn("flex flex-wrap items-center justify-end gap-2.5", isQuick && "mt-auto")}>
        {purchase && (
          <Button variant="danger" onClick={() => void handleDelete()} className="mr-auto">
            <Trash2 className="h-4 w-4" aria-hidden /> Excluir
          </Button>
        )}
        <Button type="submit" disabled={isSaving} className={isQuick ? "h-12 w-full" : "max-sm:w-full"}>
          {purchase ? "Salvar compra" : "Lançar compra"}
        </Button>
      </div>
    </form>
  );
}
