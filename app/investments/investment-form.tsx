"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { createInvestmentAction, deleteInvestmentAction, editInvestmentAction, restoreInvestmentAction } from "@/actions/investment.actions";
import { FormField } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { CurrencyInput } from "@/components/ui/currency-input";
import { Input } from "@/components/ui/input";
import { monthLabel, monthName } from "@/lib/month";
import { parseCurrencyInput } from "@/lib/utils";
import type { Position } from "@/types/investment";
import type { MonthKey } from "@/types/month";

import { showRemovalToast } from "../_dashboard/removal-toast";

const formSchema = z.object({
  name: z.string().trim().min(1, "Dê um nome para o valor").max(60, "Use no máximo 60 caracteres"),
  amount: z.string().refine((value) => parseCurrencyInput(value) > 0, "Informe um valor maior que zero"),
});

type FormValues = z.infer<typeof formSchema>;

interface InvestmentFormProps {
  /** Mês que está na tela. */
  month: MonthKey;
  /** Presente ao editar. */
  position?: Position;
  onClose: () => void;
}

export function InvestmentForm({ month, position, onClose }: InvestmentFormProps) {
  const [error, setError] = useState<string | undefined>();
  const investment = position?.investment;
  const { register, control, handleSubmit, formState } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: investment?.name ?? "",
      amount: position ? String(Math.round(position.balance * 100)) : "",
    },
  });

  async function onSubmit(data: FormValues) {
    const input = { month, name: data.name, amount: parseCurrencyInput(data.amount) };
    const result = await (investment ? editInvestmentAction(investment.id, input) : createInvestmentAction(input));
    if (result.error) {
      setError(result.error);
      return;
    }
    onClose();
  }

  async function handleDelete() {
    if (!investment) return;

    const result = await deleteInvestmentAction(investment.id);
    if (!result.removed) {
      // Por aviso: a linha, e este formulário com ela, saem da tela antes de o banco responder.
      toast.error(result.error);
      return;
    }
    showRemovalToast(`“${investment.name}” excluído.`, result.removed, restoreInvestmentAction);
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-1 flex-col gap-4">
      <FormField label="Nome" htmlFor="investment-name" error={formState.errors.name?.message}>
        <Input
          id="investment-name"
          autoFocus
          autoComplete="off"
          placeholder="Ex.: Reserva de emergência"
          {...register("name")}
        />
      </FormField>
      <FormField label={`Valor em ${monthName(month)}`} htmlFor="investment-amount" error={formState.errors.amount?.message}>
        <Controller
          control={control}
          name="amount"
          render={({ field }) => (
            <CurrencyInput
              ref={field.ref}
              id="investment-amount"
              value={field.value}
              onValueChange={field.onChange}
              onBlur={field.onBlur}
              className="money font-semibold"
            />
          )}
        />
      </FormField>
      <p className="text-[13px] text-muted">
        {investment
          ? `Guardou mais, resgatou ou quer acertar com o saldo do banco? O novo valor vale de ${monthLabel(month)} em diante; os meses anteriores não mudam.`
          : `Começa a render em ${monthLabel(month)}.`}
      </p>
      {error && (
        <p role="alert" className="text-[13px] text-bad">
          {error}
        </p>
      )}

      <div className="mt-auto flex flex-col gap-4">
        {investment && (
          <div className="border-t border-line pt-4">
            <Button type="button" variant="danger" size="sm" onClick={handleDelete}>
              Excluir de todos os meses
            </Button>
          </div>
        )}
        <div className="flex flex-wrap gap-2.5">
          <Button type="submit" size="lg" disabled={formState.isSubmitting}>
            {investment ? "Salvar" : "Adicionar"}
          </Button>
          <Button type="button" variant="outline" size="lg" onClick={onClose}>
            Cancelar
          </Button>
        </div>
      </div>
    </form>
  );
}
