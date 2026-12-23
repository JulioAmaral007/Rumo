"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { setClosingDayAction } from "@/actions/pay-cycle.actions";
import { FormField } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { monthName, shiftMonth } from "@/lib/month";
import { capitalize } from "@/lib/utils";
import { closingDayInputSchema, MAX_CLOSING_DAY, type ClosingDayInput } from "@/schemas/pay-cycle.schema";
import { getClosingDay, getPayCycle, withClosingDay } from "@/services/pay-cycle.service";
import type { PayCycleRules } from "@/types/income";
import type { MonthKey } from "@/types/month";

import { cycleRange, monthOptions } from "./cycle-labels";
import { SettingsPreview } from "./settings-section";

const DAY_OPTIONS = Array.from({ length: MAX_CLOSING_DAY }, (_, index) => {
  const day = index + 1;
  return { value: String(day), label: day === MAX_CLOSING_DAY ? "Último dia do mês" : `Dia ${day}` };
});

interface ClosingDayFormProps {
  payCycle: PayCycleRules;
  /** O ciclo em andamento hoje. */
  currentMonth: MonthKey;
}

/** O dia em que o salário fecha, de um mês em diante. */
export function ClosingDayForm({ payCycle, currentMonth }: ClosingDayFormProps) {
  const { control, handleSubmit, formState } = useForm<ClosingDayInput>({
    resolver: zodResolver(closingDayInputSchema),
    defaultValues: { fromMonth: currentMonth, day: getClosingDay(currentMonth, payCycle) },
  });
  const { fromMonth = currentMonth, day = 1 } = useWatch({ control });
  const next = withClosingDay(payCycle, { fromMonth, day });
  const following = shiftMonth(fromMonth, 1);

  async function onSubmit(data: ClosingDayInput) {
    const result = await setClosingDayAction(data);
    if (result.error) toast.error(result.error);
    else toast.success("Configuração salva.");
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex w-full flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 @xs:grid-cols-2">
        <FormField label="Fecha no" htmlFor="closing-day" error={formState.errors.day?.message}>
          <Controller
            control={control}
            name="day"
            render={({ field }) => (
              <Select
                id="closing-day"
                value={String(field.value)}
                options={DAY_OPTIONS}
                onChange={(value) => field.onChange(Number(value))}
              />
            )}
          />
        </FormField>
        <FormField label="A partir de" htmlFor="closing-from" error={formState.errors.fromMonth?.message}>
          <Controller
            control={control}
            name="fromMonth"
            render={({ field }) => (
              <Select
                id="closing-from"
                value={field.value}
                options={monthOptions(currentMonth, 3, 12)}
                onChange={field.onChange}
              />
            )}
          />
        </FormField>
      </div>
      <SettingsPreview>
        {capitalize(monthName(fromMonth))} vai de <strong>{cycleRange(getPayCycle(fromMonth, next))}</strong> e{" "}
        {monthName(following)}, de <strong>{cycleRange(getPayCycle(following, next))}</strong>. Os ciclos anteriores não
        mudam.
      </SettingsPreview>
      <Button type="submit" size="lg" className="@xs:self-end" disabled={formState.isSubmitting}>
        Salvar
      </Button>
    </form>
  );
}
