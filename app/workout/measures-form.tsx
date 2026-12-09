"use client";

import { useState } from "react";
import { Check, CircleAlert, Sunrise } from "lucide-react";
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
import { TrainingPreview } from "./measures-preview";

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

  const hasHistory = MEASURES.some(({ key }) => isDateValue(date) && workoutService.getMeasureBefore(measures, key, date));
  const filledCount = MEASURES.filter(({ key }) => (fields[key] ?? "").trim() !== "").length;

  function setField(key: MeasureKey, value: string) {
    setFields({ ...fields, [key]: value });
    setError(undefined);
  }

  /** "anterior · 72,4 kg · 05/12 · +1,2": de onde a medida veio e quanto mudou, quando já há uma digitada. */
  function renderBefore(key: MeasureKey, unit: string, className: string) {
    const before = isDateValue(date) ? workoutService.getMeasureBefore(measures, key, date) : null;
    if (!before) return null;
    const typed = parseDecimal(fields[key] ?? "");
    return (
      <p className={className}>
        anterior · {formatDecimal(before.value, 1)} {unit} · {dayMonthLabel(before.date)}
        {typed !== null && Number.isFinite(typed) && ` · ${formatDelta(typed - before.value)}`}
      </p>
    );
  }

  const weight = MEASURES[0];
  const circumferences = MEASURES.slice(1);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
      noValidate
      className="flex flex-1 flex-col gap-5"
    >
      <div className="flex items-start gap-3 rounded-[18px] bg-sunken p-4">
        <span className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-lime-soft text-good">
          <Sunrise className="h-[18px] w-[18px]" aria-hidden />
        </span>
        <p className="pt-1 text-[13.5px] leading-snug text-muted">
          Mesmo horário, de preferência em jejum e pela manhã. Fita na pele, sem apertar, braço relaxado.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Dia" htmlFor="measure-date">
          <DatePicker id="measure-date" max={today} value={date} onChange={changeDate} />
        </FormField>

        <div>
          <FormField label={`${weight.label} · ${weight.unit}`} htmlFor={`measure-${weight.key}`} labelClassName="max-sm:text-center">
            {/* No celular o peso é o número grande do formulário; de `sm` em diante é um campo como os outros. */}
            <Input
              id={`measure-${weight.key}`}
              inputMode="decimal"
              autoComplete="off"
              placeholder="0,0"
              value={fields[weight.key] ?? ""}
              onChange={(event) => setField(weight.key, event.target.value)}
              wrapperClassName="max-sm:h-auto max-sm:justify-center max-sm:bg-transparent max-sm:px-0 max-sm:ring-0"
              className="max-sm:w-[5.5ch] max-sm:tracking-tight max-sm:text-center max-sm:text-[56px] max-sm:leading-none max-sm:font-semibold"
              trailing={<span className="text-[14px] text-faint max-sm:text-[22px] max-sm:text-muted">{weight.unit}</span>}
            />
          </FormField>
          {renderBefore(weight.key, weight.unit, "mt-1.5 text-[12px] text-faint max-sm:text-center")}
        </div>
      </div>

      <div>
        <p className="eyebrow mb-2.5">Circunferências · cm</p>
        <div className="grid grid-cols-2 gap-x-3 gap-y-3 sm:grid-cols-3 sm:gap-y-4">
          {circumferences.map(({ key, label, unit }) => (
            <div key={key}>
              {/* Dois rótulos para o mesmo campo, um por tamanho de tela: o que está escondido não conta para o leitor de tela. */}
              <label htmlFor={`measure-${key}`} className="mb-1.5 hidden text-[13px] text-muted sm:block">
                {label}
              </label>
              <div className="flex h-12 items-center gap-2 rounded-[14px] bg-sunken px-3.5 ring-1 ring-inset ring-line transition-shadow focus-within:ring-ink">
                <label htmlFor={`measure-${key}`} className="min-w-0 truncate text-[14px] text-muted sm:hidden">
                  {label}
                </label>
                <input
                  id={`measure-${key}`}
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="—"
                  value={fields[key] ?? ""}
                  onChange={(event) => setField(key, event.target.value)}
                  className="w-full min-w-0 flex-1 bg-transparent text-[16px] font-semibold text-ink outline-none placeholder:font-normal placeholder:text-faint max-sm:text-right"
                />
                <span className="hidden text-[13px] text-faint sm:inline">{unit}</span>
              </div>
              {renderBefore(key, unit, "mt-1 text-[11.5px] leading-tight text-faint max-sm:text-right")}
            </div>
          ))}
        </div>
      </div>

      <TrainingPreview fields={fields} measures={measures} date={date} filledCount={filledCount} hasHistory={hasHistory} />

      {error && (
        <p role="alert" className="flex items-start gap-2 text-[13px] text-bad">
          <CircleAlert className="mt-px h-4 w-4 flex-none" aria-hidden />
          {error}
        </p>
      )}

      <div className="mt-auto flex gap-2.5 sm:justify-end">
        <Button type="button" variant="outline" size="lg" onClick={onClose} className="hidden sm:inline-flex">
          Cancelar
        </Button>
        <Button type="submit" size="lg" disabled={isSaving} className="max-sm:w-full">
          <Check className="h-[18px] w-[18px]" aria-hidden />
          Salvar medidas
        </Button>
      </div>
    </form>
  );
}
