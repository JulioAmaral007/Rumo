"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";

import { setYieldSettingsAction } from "@/actions/investment.actions";
import { FormField } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { dayMonthLabel } from "@/lib/month";
import * as investmentService from "@/services/investment.service";
import type { OfficialCdi } from "@/types/cdi";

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
  /** A taxa do Banco Central; `null` enquanto não chega ou quando ele não responde. */
  official: OfficialCdi | null;
  onDone: () => void;
  /** Dentro das configurações: sem foco automático e sem "Cancelar" (não há o que fechar). */
  embedded?: boolean;
}

/** O CDI vem do Banco Central (`use-cdi.ts`); aqui se corrige a taxa à mão e se diz quanto dela o dinheiro rende. */
export function YieldSettingsForm({ cdiRate, cdiPercent, official, onDone, embedded = false }: YieldSettingsFormProps) {
  const [error, setError] = useState<string | undefined>();
  const { register, control, handleSubmit, setValue, formState } = useForm<FormValues>({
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

  const isOfficial = official !== null && parseRate(values.cdiRate ?? "") === official.annualRate;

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
      {official && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[13px] leading-snug text-muted">
          <p className="money">
            {isOfficial
              ? `É a taxa do Banco Central em ${dayMonthLabel(official.date)}. Muda sozinha quando ele mudar.`
              : `O Banco Central mostra ${percentFormat.format(official.annualRate)}% em ${dayMonthLabel(official.date)}. A sua fica até você trocar.`}
          </p>
          {!isOfficial && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setValue("cdiRate", String(official.annualRate).replace(".", ","), { shouldDirty: true, shouldValidate: true })
              }
            >
              Usar a do Banco Central
            </Button>
          )}
        </div>
      )}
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
