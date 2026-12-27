"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useController, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { setCycleDatesAction } from "@/actions/pay-cycle.actions";
import { FormField } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import { addDaysToDate, dateInMonth, dayMonthLabel, daysInMonth, monthName, shiftMonth } from "@/lib/month";
import { cycleDatesInputSchema, type CycleDatesInput } from "@/schemas/pay-cycle.schema";
import { getPayCycle } from "@/services/pay-cycle.service";
import type { PayCycleRules } from "@/types/income";
import type { MonthKey } from "@/types/month";

import { SettingsPreview } from "./settings-section";

interface CycleDatesFormProps {
  payCycle: PayCycleRules;
  month: MonthKey;
}

/** O início e o fim de um ciclo só. Quem usa dá uma `key` por mês: os campos recomeçam ao trocar. */
export function CycleDatesForm({ payCycle, month }: CycleDatesFormProps) {
  const cycle = getPayCycle(month, payCycle);
  const { control, handleSubmit, formState } = useForm<CycleDatesInput>({
    resolver: zodResolver(cycleDatesInputSchema),
    defaultValues: { month, start: cycle.start, end: cycle.end },
  });
  const {
    field: { ref: startRef, ...startField },
    fieldState: startState,
  } = useController({ control, name: "start" });
  const {
    field: { ref: endRef, ...endField },
    fieldState: endState,
  } = useController({ control, name: "end" });
  const values = useWatch({ control });
  const preview = cycleDatesInputSchema.safeParse(values);
  const previous = shiftMonth(month, -1);

  async function onSubmit(data: CycleDatesInput) {
    const result = await setCycleDatesAction(data);
    if (result.error) toast.error(result.error);
    else toast.success("Configuração salva.");
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex w-full flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 @xs:grid-cols-2">
        <FormField label="Início" htmlFor="cycle-start" error={startState.error?.message}>
          <DatePicker
            id="cycle-start"
            ref={startRef}
            value={startField.value}
            onChange={startField.onChange}
            onBlur={startField.onBlur}
            min={dateInMonth(previous, 2)}
            max={dateInMonth(month, 1)}
            aria-invalid={startState.invalid}
          />
        </FormField>
        <FormField label="Fim" htmlFor="cycle-end" error={endState.error?.message}>
          <DatePicker
            id="cycle-end"
            ref={endRef}
            value={endField.value}
            onChange={endField.onChange}
            onBlur={endField.onBlur}
            min={dateInMonth(month, 1)}
            max={dateInMonth(month, daysInMonth(month))}
            aria-invalid={endState.invalid}
          />
        </FormField>
      </div>
      {preview.success && (
        <SettingsPreview>
          {/* Os vizinhos acompanham: sem isso sobraria ou faltaria dia. */}
          O ciclo de {monthName(previous)} passa a fechar em{" "}
          <strong>{dayMonthLabel(addDaysToDate(preview.data.start, -1))}</strong> e o de{" "}
          {monthName(shiftMonth(month, 1))} começa em <strong>{dayMonthLabel(addDaysToDate(preview.data.end, 1))}</strong>.
        </SettingsPreview>
      )}
      <Button type="submit" size="lg" className="@xs:self-end" disabled={formState.isSubmitting}>
        Salvar
      </Button>
    </form>
  );
}
