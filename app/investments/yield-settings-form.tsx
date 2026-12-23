"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";

import { setYieldSettingsAction } from "@/actions/investment.actions";
import { FormField } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import * as investmentService from "@/services/investment.service";

import { SettingsPreview } from "../_settings/settings-section";

/** Aceita "13,65" ou "13.65". */
function parseRate(value: string): number {
  return Number(value.trim().replace(",", "."));
}

const percentFormat = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });

const formSchema = z.object({
  cdiRate: z.string().refine((value) => {
    const rate = parseRate(value);
    return rate > 0 && rate <= 100;
  }, "Informe o CDI ao ano, como 13,65"),
  cdiPercent: z.string().refine((value) => {
    const percent = parseRate(value);
    return percent > 0 && percent <= 1000;
  }, "Informe o percentual, como 115"),
});

type FormValues = z.infer<typeof formSchema>;

interface YieldSettingsFormProps {
  cdiRate: number;
  cdiPercent: number;
  onDone: () => void;
  /** Dentro das configurações: sem foco automático e sem "Cancelar" (não há o que fechar). */
  embedded?: boolean;
}

/** O CDI muda junto com a Selic e o app não o busca sozinho: é aqui que ele é atualizado. */
export function YieldSettingsForm({ cdiRate, cdiPercent, onDone, embedded = false }: YieldSettingsFormProps) {
  const [error, setError] = useState<string | undefined>();
  const { register, control, handleSubmit, formState } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      cdiRate: String(cdiRate).replace(".", ","),
      cdiPercent: String(cdiPercent).replace(".", ","),
    },
  });
  const values = useWatch({ control });
  const monthlyRate = investmentService.getMonthlyRate({
    cdiRate: parseRate(values.cdiRate ?? ""),
    cdiPercent: parseRate(values.cdiPercent ?? ""),
  });

  async function onSubmit(data: FormValues) {
    const result = await setYieldSettingsAction({
      cdiRate: parseRate(data.cdiRate),
      cdiPercent: parseRate(data.cdiPercent),
    });
    if (result.error) {
      setError(result.error);
      return;
    }
    onDone();
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-1 flex-col gap-5">
      <div className="grid grid-cols-1 gap-4 @md:grid-cols-2">
        <FormField label="CDI ao ano (%)" htmlFor="cdi-rate" error={formState.errors.cdiRate?.message}>
          <Input id="cdi-rate" autoFocus={!embedded} inputMode="decimal" autoComplete="off" {...register("cdiRate")} />
        </FormField>
        <FormField label="Quanto do CDI rende (%)" htmlFor="cdi-percent" error={formState.errors.cdiPercent?.message}>
          <Input id="cdi-percent" inputMode="decimal" autoComplete="off" {...register("cdiPercent")} />
        </FormField>
      </div>
      <SettingsPreview>
        {monthlyRate > 0 ? (
          <>
            Rende cerca de <strong className="money font-semibold">{percentFormat.format(monthlyRate * 100)}% ao mês</strong>,
            antes do imposto.{" "}
          </>
        ) : null}
        A nova taxa recalcula as estimativas de todos os meses.
      </SettingsPreview>
      {error && (
        <p role="alert" className="text-[12.5px] text-bad">
          {error}
        </p>
      )}
      <div className="mt-auto flex flex-col gap-2.5 @md:flex-row @md:justify-end">
        <Button type="submit" size="lg" disabled={formState.isSubmitting}>
          Salvar
        </Button>
        {!embedded && (
          <Button type="button" variant="outline" size="lg" onClick={onDone}>
            Cancelar
          </Button>
        )}
      </div>
    </form>
  );
}
