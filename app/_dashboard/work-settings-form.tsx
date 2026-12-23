"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch } from "react-hook-form";
import { z } from "zod";

import { setWorkSettingsAction } from "@/actions/income.actions";
import { FormField } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { CurrencyInput } from "@/components/ui/currency-input";
import { Input } from "@/components/ui/input";
import { formatCurrencyBRL, parseCurrencyInput, round2 } from "@/lib/utils";

import { SettingsPreview } from "../_settings/settings-section";

/** Aceita "8", "8,5" ou "8.5". */
function parseHours(value: string): number {
  return Number(value.trim().replace(",", "."));
}

const formSchema = z.object({
  rate: z.string().refine((value) => parseCurrencyInput(value) > 0, "Informe quanto vale a sua hora"),
  hours: z.string().refine((value) => {
    const hours = parseHours(value);
    return hours > 0 && hours <= 24;
  }, "Informe de 0,5 a 24 horas"),
});

type FormValues = z.infer<typeof formSchema>;

interface WorkSettingsFormProps {
  hourlyRate: number;
  hoursPerDay: number;
  onDone: () => void;
  /** Dentro das configurações: sem foco automático e sem "Cancelar" (não há o que fechar). */
  embedded?: boolean;
}

/** Valor da hora e jornada: é com isso que o salário previsto é calculado. */
export function WorkSettingsForm({ hourlyRate, hoursPerDay, onDone, embedded = false }: WorkSettingsFormProps) {
  const [error, setError] = useState<string | undefined>();
  const { register, control, handleSubmit, formState } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      rate: String(Math.round(hourlyRate * 100)),
      hours: String(hoursPerDay).replace(".", ","),
    },
  });
  const values = useWatch({ control });
  const dayValue = round2(parseCurrencyInput(values.rate ?? "") * parseHours(values.hours ?? ""));

  async function onSubmit(data: FormValues) {
    const result = await setWorkSettingsAction({
      hourlyRate: parseCurrencyInput(data.rate),
      hoursPerDay: parseHours(data.hours),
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
        <FormField label="Valor da hora" htmlFor="hourly-rate" error={formState.errors.rate?.message}>
          <Controller
            control={control}
            name="rate"
            render={({ field }) => (
              <CurrencyInput
                ref={field.ref}
                id="hourly-rate"
                autoFocus={!embedded}
                value={field.value}
                onValueChange={field.onChange}
                onBlur={field.onBlur}
                className="money font-semibold"
              />
            )}
          />
        </FormField>
        <FormField label="Horas por dia" htmlFor="hours-per-day" error={formState.errors.hours?.message}>
          <Input id="hours-per-day" inputMode="decimal" autoComplete="off" {...register("hours")} />
        </FormField>
      </div>
      <SettingsPreview>
        {dayValue > 0 ? (
          <>
            Cada dia útil sem lançamento vale <strong className="money font-semibold">{formatCurrencyBRL(dayValue)}</strong>.{" "}
          </>
        ) : null}
        Vale para os dias sem lançamento; os valores que você já lançou não mudam.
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
