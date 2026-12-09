"use client";

import { useState } from "react";
import { toast } from "sonner";

import { saveMeasuresAction } from "@/actions/workout.actions";
import { FormField } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import { Input } from "@/components/ui/input";
import { formatDecimal, parseDecimal } from "@/lib/decimal";
import { dayMonthLabel, isDateValue } from "@/lib/month";
import * as workoutService from "@/services/workout.service";
import type { MeasureKey, Workout } from "@/types/workout";

import { HIDDEN_MEASURE_KEYS, MEASURES, formatDelta } from "./format";

/** Só as medidas que o formulário mostra. */
type Fields = Partial<Record<MeasureKey, string>>;

function fieldsOf(measures: Workout["measures"], date: string): Fields {
  const day = measures[date] ?? {};
  return Object.fromEntries(
    MEASURES.map(({ key }) => [key, day[key] !== undefined ? formatDecimal(day[key], 2) : ""])
  ) as Fields;
}

interface MeasuresFormProps {
  measures: Workout["measures"];
  today: string;
  onClose: () => void;
}

/** As medidas de um dia (hoje, por padrão). Campo vazio apaga a medida do dia; com todos vazios, o dia some. */
export function MeasuresForm({ measures, today, onClose }: MeasuresFormProps) {
  const [date, setDate] = useState(today);
  const [fields, setFields] = useState<Fields>(() => fieldsOf(measures, today));
  const [error, setError] = useState<string | undefined>();
  const [isSaving, setIsSaving] = useState(false);

  function changeDate(next: string) {
    setDate(next);
    setError(undefined);
    // Cada dia tem as próprias medidas: escolher um que já existe mostra o que foi guardado nele.
    if (isDateValue(next)) setFields(fieldsOf(measures, next));
  }

  async function submit() {
    if (!isDateValue(date) || date > today) {
      setError("Escolha um dia que já passou ou hoje.");
      return;
    }
    const values: Partial<Record<MeasureKey, number>> = {};
    for (const { key, label } of MEASURES) {
      const value = parseDecimal(fields[key] ?? "");
      if (value === null) continue;
      if (!Number.isFinite(value) || value <= 0) {
        setError(`${label}: use um número maior que zero, como 72,4.`);
        return;
      }
      values[key] = value;
    }
    // O que o formulário não mostra mais não pode ser apagado só porque o campo não existe.
    for (const key of HIDDEN_MEASURE_KEYS) {
      const kept = measures[date]?.[key];
      if (kept !== undefined) values[key] = kept;
    }

    setIsSaving(true);
    const result = await saveMeasuresAction({ date, values });
    setIsSaving(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    toast.success(Object.keys(values).length > 0 ? "Medidas salvas." : "Medidas do dia apagadas.");
    onClose();
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
      noValidate
      className="flex flex-1 flex-col gap-4"
    >
      <p className="text-[14px] text-muted">
        Mesmo horário, de preferência em jejum e pela manhã. Fita na pele, sem apertar, braço relaxado.
      </p>

      <FormField label="Dia" htmlFor="measure-date">
        <DatePicker id="measure-date" max={today} value={date} onChange={changeDate} />
      </FormField>

      <div className="grid grid-cols-2 gap-x-3 gap-y-4">
        {MEASURES.map(({ key, label, unit }) => {
          const before = isDateValue(date) ? workoutService.getMeasureBefore(measures, key, date) : null;
          const typed = parseDecimal(fields[key] ?? "");
          return (
            <div key={key}>
              <FormField label={`${label} · ${unit}`} htmlFor={`measure-${key}`}>
                <Input
                  id={`measure-${key}`}
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder={unit}
                  value={fields[key] ?? ""}
                  onChange={(event) => {
                    setFields({ ...fields, [key]: event.target.value });
                    setError(undefined);
                  }}
                />
              </FormField>
              {before && (
                <p className="mt-1 text-[12px] text-faint">
                  anterior · {formatDecimal(before.value, 1)} {unit} · {dayMonthLabel(before.date)}
                  {typed !== null && Number.isFinite(typed) && ` · ${formatDelta(typed - before.value)}`}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {error && (
        <p role="alert" className="text-[13px] text-bad">
          {error}
        </p>
      )}

      <div className="mt-auto flex flex-wrap gap-2.5">
        <Button type="submit" size="lg" disabled={isSaving}>
          Salvar
        </Button>
        <Button type="button" variant="outline" size="lg" onClick={onClose}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}
