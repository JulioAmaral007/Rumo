"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import {
  createExpenseAction,
  deleteExpenseAction,
  editExpenseAction,
  stopExpenseAction,
  undoRemovalAction,
} from "@/actions/expense.actions";
import { FormField } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { CurrencyInput } from "@/components/ui/currency-input";
import { Input } from "@/components/ui/input";
import { monthLabel, monthName, shiftMonth } from "@/lib/month";
import { cn, formatCurrencyBRL, parseCurrencyInput, round2 } from "@/lib/utils";
import { expenseFormSchema, type ExpenseFormValues } from "@/schemas/expense.schema";
import type { ExpenseKind, Occurrence } from "@/types/expense";
import type { MonthKey } from "@/types/month";

import { showRemovalToast } from "./removal-toast";

interface ExpenseFormProps {
  /** Mês que está na tela. */
  month: MonthKey;
  /** Presente ao editar. */
  occurrence?: Occurrence;
  onClose: () => void;
}

const KIND_OPTIONS: { value: ExpenseKind; label: string }[] = [
  { value: "fixed", label: "Fixo" },
  { value: "installment", label: "Parcelado" },
  { value: "single", label: "Avulso" },
];

const SCOPE_OPTIONS = ["forward", "month"] as const;

const pillGroupClass = "flex gap-1 rounded-full border border-line p-[3px]";

function pillClass(selected: boolean): string {
  return cn(
    "min-h-9 flex-1 cursor-pointer rounded-full px-3 py-1 text-[13px] font-medium transition-colors",
    selected ? "bg-lime-soft text-ink ring-1 ring-inset ring-lime-line" : "text-muted hover:text-ink"
  );
}

/** O que muda no formulário conforme o tipo. */
const KIND_COPY: Record<ExpenseKind, { example: string; amountLabel: string }> = {
  fixed: { example: "Ex.: Internet", amountLabel: "Valor por mês" },
  installment: { example: "Ex.: Geladeira", amountLabel: "Valor de cada parcela" },
  single: { example: "Ex.: Remédio", amountLabel: "Valor" },
};

/** Frase que confirma o que será salvo: em quais meses o gasto conta. */
function preview(values: ExpenseFormValues, month: MonthKey): string | null {
  if (values.kind === "fixed") return `Repete todo mês a partir de ${monthLabel(month)}.`;
  if (values.kind === "single") return `Conta só em ${monthLabel(month)}; não se repete.`;

  const amount = parseCurrencyInput(values.amount);
  const total = Number(values.installments);
  const current = Number(values.currentNumber);
  if (!Number.isInteger(total) || !Number.isInteger(current) || total < 2 || current < 1 || current > total) {
    return null;
  }

  const lastMonth = shiftMonth(month, total - current);
  const sum = amount > 0 ? ` · ${formatCurrencyBRL(round2(amount * total))} no total` : "";
  return `Última parcela em ${monthLabel(lastMonth)}${sum}.`;
}

export function ExpenseForm({ month, occurrence, onClose }: ExpenseFormProps) {
  const [error, setError] = useState<string | undefined>();
  const [addedCount, setAddedCount] = useState(0);
  const expense = occurrence?.expense;
  const idSuffix = expense?.id ?? "new";

  const { register, control, handleSubmit, formState, reset, setFocus } = useForm<ExpenseFormValues>({
    resolver: zodResolver(expenseFormSchema),
    defaultValues: {
      kind: expense?.kind ?? "fixed",
      name: expense?.name ?? "",
      amount: occurrence ? String(Math.round(occurrence.amount * 100)) : "",
      installments: expense?.kind === "installment" ? String(expense.installments) : "",
      currentNumber: String(occurrence?.installmentNumber ?? 1),
      scope: "forward",
    },
  });
  const values = useWatch({ control }) as ExpenseFormValues;

  // Num efeito porque o `reset` registra os campos de novo: logo depois dele ainda não há "Nome" para focar.
  useEffect(() => {
    if (addedCount > 0) setFocus("name");
  }, [addedCount, setFocus]);
  const hint = preview(values, month);
  const isInstallment = values.kind === "installment";
  // Só faz sentido perguntar o alcance quando o valor de um fixo muda.
  const amountChanged =
    expense?.kind === "fixed" && parseCurrencyInput(values.amount) !== (occurrence?.amount ?? 0);

  function onSubmit(data: ExpenseFormValues) {
    setError(undefined);
    const common = { month, name: data.name, amount: parseCurrencyInput(data.amount) };
    const installment = {
      installments: Number(data.installments),
      currentNumber: Number(data.currentNumber),
    };
    const input =
      data.kind === "installment"
        ? { ...common, ...installment, kind: "installment" as const }
        : data.kind === "fixed"
          ? { ...common, kind: "fixed" as const }
          : { ...common, kind: "single" as const };

    const result = expense
      ? editExpenseAction(expense.id, input.kind === "fixed" ? { ...input, scope: data.scope } : input)
      : createExpenseAction(input);

    if (result.error) {
      setError(result.error);
      return;
    }

    if (expense) {
      onClose();
      return;
    }

    // Continua aberto e no mesmo tipo: facilita cadastrar vários em sequência.
    toast.success(`“${common.name}” adicionado.`);
    reset({ kind: data.kind, name: "", amount: "", installments: "", currentNumber: "1", scope: "forward" });
    setAddedCount((count) => count + 1);
  }

  function handleDeleteEverywhere() {
    if (!expense) return;

    const result = deleteExpenseAction(expense.id);
    if (!result.snapshot) {
      setError(result.error);
      return;
    }
    const where = expense.kind === "single" ? "" : " de todos os meses";
    showRemovalToast(`“${expense.name}” excluído${where}.`, result.snapshot, undoRemovalAction);
  }

  function handleStop() {
    if (!expense) return;

    const result = stopExpenseAction(expense.id, month);
    if (!result.snapshot) {
      setError(result.error);
      return;
    }
    showRemovalToast(
      `“${expense.name}” não conta mais a partir de ${monthLabel(month)}.`,
      result.snapshot,
      undoRemovalAction
    );
    onClose();
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="flex flex-1 flex-col gap-4"
    >
      {!expense && (
        <Controller
          control={control}
          name="kind"
          render={({ field }) => (
            <div className={pillGroupClass} role="radiogroup" aria-label="Tipo de gasto">
              {KIND_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={field.value === option.value}
                  onClick={() => field.onChange(option.value)}
                  className={pillClass(field.value === option.value)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          )}
        />
      )}

      <div className="grid grid-cols-1 gap-4 @sm:grid-cols-2">
        <div className="@sm:col-span-2">
          <FormField label="Nome" htmlFor={`name-${idSuffix}`} error={formState.errors.name?.message}>
            <Input
              id={`name-${idSuffix}`}
              autoFocus
              autoComplete="off"
              placeholder={KIND_COPY[values.kind].example}
              {...register("name")}
            />
          </FormField>
        </div>
        <div className="@sm:col-span-2">
          <FormField
            label={KIND_COPY[values.kind].amountLabel}
            htmlFor={`amount-${idSuffix}`}
            error={formState.errors.amount?.message}
          >
            <Controller
              control={control}
              name="amount"
              render={({ field }) => (
                <CurrencyInput
                  ref={field.ref}
                  id={`amount-${idSuffix}`}
                  value={field.value}
                  onValueChange={field.onChange}
                  onBlur={field.onBlur}
                  className="money font-semibold"
                />
              )}
            />
          </FormField>
        </div>

        {isInstallment && (
          <>
            <FormField
              label="Total de parcelas"
              htmlFor={`installments-${idSuffix}`}
              error={formState.errors.installments?.message}
            >
              <Input
                id={`installments-${idSuffix}`}
                inputMode="numeric"
                autoComplete="off"
                placeholder="Ex.: 10"
                {...register("installments")}
              />
            </FormField>
            <FormField
              label={`Parcela de ${monthName(month)}`}
              htmlFor={`current-${idSuffix}`}
              error={formState.errors.currentNumber?.message}
            >
              <Input
                id={`current-${idSuffix}`}
                inputMode="numeric"
                autoComplete="off"
                {...register("currentNumber")}
              />
            </FormField>
          </>
        )}
      </div>

      {amountChanged && (
        <Controller
          control={control}
          name="scope"
          render={({ field }) => (
            <div className={pillGroupClass} role="radiogroup" aria-label="Onde vale o novo valor">
              {SCOPE_OPTIONS.map((scope) => (
                <button
                  key={scope}
                  type="button"
                  role="radio"
                  aria-checked={field.value === scope}
                  onClick={() => field.onChange(scope)}
                  className={pillClass(field.value === scope)}
                >
                  {scope === "forward" ? "Deste mês em diante" : `Só em ${monthName(month)}`}
                </button>
              ))}
            </div>
          )}
        />
      )}

      {!expense && hint && <p className="text-[13px] text-muted">{hint}</p>}
      {expense?.kind === "installment" && (
        <p className="text-[13px] text-muted">As mudanças valem para todas as parcelas. {hint}</p>
      )}
      {error && (
        <p role="alert" className="text-[13px] text-bad">
          {error}
        </p>
      )}

      <div className="mt-auto flex flex-col gap-4">
        {expense && (
          <div className="flex flex-wrap gap-2 border-t border-line pt-4">
            {month > expense.startMonth && (
              <Button type="button" variant="danger" size="sm" onClick={handleStop}>
                Remover a partir de {monthName(month)}
              </Button>
            )}
            <Button type="button" variant="danger" size="sm" onClick={handleDeleteEverywhere}>
              {expense.kind === "single" ? "Excluir gasto" : "Excluir de todos os meses"}
            </Button>
          </div>
        )}
        <div className="flex flex-wrap gap-2.5">
          <Button type="submit" size="lg">
            {expense ? "Salvar" : "Adicionar"}
          </Button>
          <Button type="button" variant="outline" size="lg" onClick={onClose}>
            {expense ? "Cancelar" : "Fechar"}
          </Button>
        </div>
      </div>
    </form>
  );
}
