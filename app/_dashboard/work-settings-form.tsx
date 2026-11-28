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
}

/** Valor da hora e jornada: é com isso que o salário previsto é calculado. */
export function WorkSettingsForm({ hourlyRate, hoursPerDay, onDone }: WorkSettingsFormProps) {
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

  function onSubmit(data: FormValues) {
    const result = setWorkSettingsAction({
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
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-2">
      <div className="grid grid-cols-2 gap-2">
        <FormField label="Valor da hora" htmlFor="hourly-rate" error={formState.errors.rate?.message}>
          <Controller
            control={control}
            name="rate"
            render={({ field }) => (
              <CurrencyInput
                ref={field.ref}
                id="hourly-rate"
                autoFocus
                value={field.value}
                onValueChange={field.onChange}
                onBlur={field.onBlur}
                className="money font-bold"
              />
            )}
          />
        </FormField>
        <FormField label="Horas por dia" htmlFor="hours-per-day" error={formState.errors.hours?.message}>
          <Input id="hours-per-day" inputMode="decimal" autoComplete="off" {...register("hours")} />
        </FormField>
      </div>
      <p className="text-[12px] text-muted">
        {dayValue > 0 && `${formatCurrencyBRL(dayValue)} por dia útil. `}
        Vale para os dias sem lançamento; os valores que você já lançou não mudam.
      </p>
      {error && (
        <p role="alert" className="text-[12px] text-bad">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={onDone}>
          Cancelar
        </Button>
        <Button type="submit" size="sm">
          Salvar
        </Button>
      </div>
    </form>
  );
}
