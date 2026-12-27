"use client";

import { useMemo } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useController, useForm, useWatch } from "react-hook-form";

import { FormField } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import { timeOffSchema, type TimeOffInput } from "@/schemas/time-off.schema";
import * as timeOffService from "@/services/time-off.service";
import type { Expense } from "@/types/expense";
import type { Income } from "@/types/income";

import { TimeOffImpact } from "./time-off-impact";
import { periodLabel, planTimeOffWithToast, removeTimeOffWithToast } from "./time-off-toast";

interface TimeOffFormProps {
  income: Income;
  expenses: Expense[];
  today: string;
  /** O dia em que o período começa preenchido. */
  initialDate: string;
}

/** Marca um período de folga, com o efeito em cada mês antes de salvar, e lista as que já estão marcadas. */
export function TimeOffForm({ income, expenses, today, initialDate }: TimeOffFormProps) {
  const { control, handleSubmit, formState, setValue } = useForm<TimeOffInput>({
    resolver: zodResolver(timeOffSchema),
    defaultValues: { start: initialDate, end: initialDate },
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

  const months = useMemo(() => {
    const parsed = timeOffSchema.safeParse(values);
    if (!parsed.success) return null;
    const dates = timeOffService.getTimeOffDates(income, parsed.data);
    return timeOffService.getTimeOffImpact(income, expenses, dates, today);
  }, [values, income, expenses, today]);
  const periods = useMemo(() => timeOffService.getTimeOffPeriods(income, today), [income, today]);

  function handleStartChange(date: string) {
    startField.onChange(date);
    // O fim acompanha: um período que termina antes de começar não existe.
    if (endField.value < date) setValue("end", date, { shouldValidate: true });
  }

  return (
    <div className="flex flex-col gap-6">
      <form onSubmit={handleSubmit((input) => planTimeOffWithToast(input, today))} noValidate className="flex flex-col gap-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Primeiro dia" htmlFor="time-off-start" error={startState.error?.message}>
            <DatePicker
              id="time-off-start"
              ref={startRef}
              value={startField.value}
              onChange={handleStartChange}
              onBlur={startField.onBlur}
              min={today}
              aria-invalid={startState.invalid}
            />
          </FormField>
          <FormField label="Último dia" htmlFor="time-off-end" error={endState.error?.message}>
            <DatePicker
              id="time-off-end"
              ref={endRef}
              value={endField.value}
              onChange={endField.onChange}
              onBlur={endField.onBlur}
              min={startField.value}
              aria-invalid={endState.invalid}
            />
          </FormField>
        </div>
        {months && <TimeOffImpact months={months} />}
        <Button
          type="submit"
          size="lg"
          className="sm:self-end"
          disabled={formState.isSubmitting || months?.length === 0}
        >
          Marcar folga
        </Button>
      </form>

      {periods.length > 0 && (
        <section className="flex flex-col gap-2 border-t border-line pt-5">
          <h3 className="text-[15px] font-semibold text-ink">Folgas marcadas</h3>
          <ul className="flex flex-col">
            {periods.map((period) => (
              <li key={period.start} className="flex items-center justify-between gap-3 py-1.5">
                <span className="min-w-0 text-[14px] text-ink">
                  {periodLabel(period)}/{period.end.slice(0, 4)}
                  <span className="text-muted">
                    {" "}
                    · {period.dates.length === 1 ? "1 dia útil" : `${period.dates.length} dias úteis`}
                  </span>
                </span>
                <Button
                  variant="outline"
                  onClick={() => void removeTimeOffWithToast(period, today)}
                  aria-label={`Desmarcar a folga de ${periodLabel(period)}`}
                >
                  Desmarcar
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
