"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarSync, CreditCard, ReceiptText } from "lucide-react";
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
import { ChoiceCards } from "@/components/ui/choice-cards";
import { CurrencyInput } from "@/components/ui/currency-input";
import { Input } from "@/components/ui/input";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { monthLabel, monthName, shiftMonth } from "@/lib/month";
import { formatCurrencyBRL, parseCurrencyInput, round2 } from "@/lib/utils";
import { expenseFormSchema, type ExpenseFormValues } from "@/schemas/expense.schema";
import type { ExpenseKind, Occurrence } from "@/types/expense";
import type { MonthKey } from "@/types/month";

import { ExpenseImpact } from "./expense-impact";
import { showRemovalToast } from "./removal-toast";

interface ExpenseFormProps {
  /** Mês que está na tela. */
  month: MonthKey;
  /** Presente ao editar. */
  occurrence?: Occurrence;
  onClose: () => void;
}

/** Os tipos: no celular só o nome (pílulas); a partir de `sm`, cartões com ícone e o efeito de cada um. */
const KIND_OPTIONS: { value: ExpenseKind; label: string; description: string; icon: typeof CalendarSync }[] = [
  { value: "fixed", label: "Fixo", description: "Repete todo mês", icon: CalendarSync },
  { value: "installment", label: "Parcelado", description: "Divide em parcelas", icon: CreditCard },
  { value: "single", label: "Avulso", description: "Só neste mês", icon: ReceiptText },
];

/** Abaixo de `sm` o formulário é a folha do celular, onde o valor é o primeiro campo da tela. */
const PHONE_QUERY = "(max-width: 639px)";

/** O que muda no formulário conforme o tipo. */
const KIND_COPY: Record<ExpenseKind, { example: string; amountLabel: string }> = {
  fixed: { example: "Ex.: Internet", amountLabel: "Valor por mês" },
  installment: { example: "Ex.: Geladeira", amountLabel: "Valor total da compra" },
  single: { example: "Ex.: Remédio", amountLabel: "Valor" },
};

/** No parcelado, o campo de valor é o da compra toda: cada parcela é esse total dividido pelo número de parcelas. */
function getInstallmentAmount(totalAmount: string, installments: string): number | null {
  const count = Number(installments);
  const total = parseCurrencyInput(totalAmount);
  if (!Number.isInteger(count) || count < 2 || total <= 0) return null;
  return round2(total / count);
}

/** Frase que confirma o que será salvo: em quais meses o gasto conta. */
function preview(values: ExpenseFormValues, month: MonthKey): string | null {
  if (values.kind === "fixed") return `Repete todo mês a partir de ${monthLabel(month)}.`;
  if (values.kind === "single") return `Conta só em ${monthLabel(month)}; não se repete.`;

  const total = Number(values.installments);
  const current = Number(values.currentNumber);
  if (!Number.isInteger(total) || !Number.isInteger(current) || total < 2 || current < 1 || current > total) {
    return null;
  }

  const lastMonth = shiftMonth(month, total - current);
  const each = getInstallmentAmount(values.amount, values.installments);
  // Só o valor da parcela é guardado: quando a divisão não fecha, a soma difere do total digitado em centavos.
  const sum = each !== null ? round2(each * total) : 0;
  const rounding = sum !== parseCurrencyInput(values.amount) ? ` (somam ${formatCurrencyBRL(sum)})` : "";
  const split = each !== null ? `${total} parcelas de ${formatCurrencyBRL(each)}${rounding} · ` : "";
  return `${split}Última parcela em ${monthLabel(lastMonth)}.`;
}

export function ExpenseForm({ month, occurrence, onClose }: ExpenseFormProps) {
  const [addedCount, setAddedCount] = useState(0);
  const expense = occurrence?.expense;
  const idSuffix = expense?.id ?? "new";

  const { register, control, handleSubmit, formState, reset, setFocus } = useForm<ExpenseFormValues>({
    resolver: zodResolver(expenseFormSchema),
    defaultValues: {
      kind: expense?.kind ?? "fixed",
      name: expense?.name ?? "",
      // Ao editar um parcelado, o campo mostra a compra toda: a parcela vezes o número de parcelas.
      amount: occurrence
        ? String(
            Math.round(
              (expense?.kind === "installment" ? round2(occurrence.amount * expense.installments) : occurrence.amount) *
                100
            )
          )
        : "",
      installments: expense?.kind === "installment" ? String(expense.installments) : "",
      currentNumber: String(occurrence?.installmentNumber ?? 1),
      scope: "forward",
    },
  });
  const values = useWatch({ control }) as ExpenseFormValues;

  // Num efeito porque o `reset` registra os campos de novo: logo depois dele ainda não há campo para focar.
  // O primeiro campo é o que está no topo da tela: o valor no celular, o nome no resto.
  useEffect(() => {
    setFocus(window.matchMedia(PHONE_QUERY).matches ? "amount" : "name");
  }, [addedCount, setFocus]);
  const hint = preview(values, month);
  // O que este gasto muda no mês: no parcelado, a parcela; ao editar, só a diferença para o valor de antes.
  const eachInstallment = getInstallmentAmount(values.amount, values.installments);
  const monthAmount = values.kind === "installment" ? eachInstallment : parseCurrencyInput(values.amount);
  const delta = monthAmount === null ? 0 : round2(monthAmount - (occurrence?.amount ?? 0));
  const isInstallment = values.kind === "installment";
  // Só faz sentido perguntar o alcance quando o valor de um fixo muda.
  const amountChanged =
    expense?.kind === "fixed" && parseCurrencyInput(values.amount) !== (occurrence?.amount ?? 0);

  async function onSubmit(data: ExpenseFormValues) {
    // No parcelado, o valor digitado é o total; o que se guarda é o de cada parcela.
    const submittedInstallment = getInstallmentAmount(data.amount, data.installments);
    const common = {
      month,
      name: data.name,
      amount: data.kind === "installment" ? (submittedInstallment ?? 0) : parseCurrencyInput(data.amount),
    };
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

    const result = await (expense
      ? editExpenseAction(expense.id, input.kind === "fixed" ? { ...input, scope: data.scope } : input)
      : createExpenseAction(input));

    // Os erros vão por aviso: a mudança pode tirar este formulário da tela antes de o banco responder.
    if (result.error) {
      toast.error(result.error);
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

  async function handleDeleteEverywhere() {
    if (!expense) return;

    const result = await deleteExpenseAction(expense.id);
    if (!result.snapshot) {
      toast.error(result.error);
      return;
    }
    const where = expense.kind === "single" ? "" : " de todos os meses";
    showRemovalToast(`“${expense.name}” excluído${where}.`, result.snapshot, undoRemovalAction);
  }

  async function handleStop() {
    if (!expense) return;

    const result = await stopExpenseAction(expense.id, month);
    if (!result.snapshot) {
      toast.error(result.error);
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
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-1 flex-col gap-5">
      {!expense && (
        <Controller
          control={control}
          name="kind"
          render={({ field }) => (
            <>
              <div className="sm:hidden">
                <SegmentedControl
                  stretch
                  aria-label="Tipo de gasto"
                  options={KIND_OPTIONS}
                  value={field.value}
                  onChange={field.onChange}
                />
              </div>
              <div className="hidden sm:block">
                <p className="eyebrow mb-1.5">Tipo de gasto</p>
                <ChoiceCards
                  aria-label="Tipo de gasto"
                  options={KIND_OPTIONS}
                  value={field.value}
                  onChange={field.onChange}
                />
              </div>
            </>
          )}
        />
      )}

      {/* No celular o valor vem primeiro, grande, como o número que importa; a ordem no código é a do desktop. */}
      <div className="flex flex-col gap-4 sm:grid sm:grid-cols-2">
        <div className="sm:col-span-2">
          <FormField label="Nome" htmlFor={`name-${idSuffix}`} error={formState.errors.name?.message}>
            <Input
              id={`name-${idSuffix}`}
              autoComplete="off"
              placeholder={KIND_COPY[values.kind].example}
              {...register("name")}
            />
          </FormField>
        </div>
        <div className="max-sm:order-first max-sm:pt-1 sm:col-span-2">
          <FormField
            label={KIND_COPY[values.kind].amountLabel}
            htmlFor={`amount-${idSuffix}`}
            error={formState.errors.amount?.message}
            labelClassName="max-sm:text-center"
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
                  wrapperClassName="max-sm:h-auto max-sm:justify-center max-sm:bg-transparent max-sm:py-1 max-sm:ring-0"
                  className="money font-semibold max-sm:text-center max-sm:text-[33px] max-sm:leading-tight max-sm:tracking-tight"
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
            <SegmentedControl
              stretch
              aria-label="Onde vale o novo valor"
              options={[
                { value: "forward", label: "Deste mês em diante" },
                { value: "month", label: `Só em ${monthName(month)}` },
              ]}
              value={field.value}
              onChange={field.onChange}
            />
          )}
        />
      )}

      <ExpenseImpact month={month} kind={values.kind} delta={delta} hint={expense ? null : hint} />
      {expense?.kind === "installment" && (
        <p className="-mt-2 text-[12.5px] text-muted">As mudanças valem para todas as parcelas. {hint}</p>
      )}

      <div className="mt-auto flex flex-col gap-4">
        {expense && (
          <div className="flex flex-wrap gap-2 border-t border-line pt-4">
            {month > expense.startMonth && (
              <Button type="button" variant="danger" onClick={handleStop}>
                Remover a partir de {monthName(month)}
              </Button>
            )}
            <Button type="button" variant="danger" onClick={handleDeleteEverywhere}>
              {expense.kind === "single" ? "Excluir gasto" : "Excluir de todos os meses"}
            </Button>
          </div>
        )}
        {/* O X do topo já fecha no celular; o botão "Fechar" só aparece onde sobra espaço. */}
        <div className="flex flex-col gap-2.5 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" size="lg" onClick={onClose} className="hidden sm:inline-flex">
            {expense ? "Cancelar" : "Fechar"}
          </Button>
          <Button type="submit" size="lg" disabled={formState.isSubmitting} className="max-sm:h-14 max-sm:w-full max-sm:text-[15px]">
            {expense ? "Salvar" : "Adicionar gasto"}
          </Button>
        </div>
      </div>
    </form>
  );
}
