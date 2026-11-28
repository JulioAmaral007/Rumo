"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "sonner";

import {
  removeDailyEarningAction,
  restoreDailyEarningAction,
  setDailyHoursAction,
} from "@/actions/income.actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { formatHours, parseHoursInput } from "@/lib/hours";
import { WEEKDAY_NAMES, dayLabel, dayMonthLabel, monthName, shiftMonth, weekdayOfDate } from "@/lib/month";
import { cn, formatCurrencyBRL, round2 } from "@/lib/utils";
import * as incomeService from "@/services/income.service";
import type { CycleEarnings, EarningDay, WorkedHours } from "@/types/income";
import type { MonthKey } from "@/types/month";

interface EarningsCalendarProps {
  earnings: CycleEarnings;
  /** É com ele que as horas lançadas viram o valor do dia. */
  hourlyRate: number;
  /** "YYYY-MM-DD" de hoje. */
  today: string;
  selectedDate: string;
  onSelectDate: (date: string) => void;
  /** Troca o salário (ciclo) mostrado no calendário e no acumulado. */
  onPayMonthChange: (month: MonthKey) => void;
  className?: string;
}

const FORM_ID = "earning-form";
const MORNING_ID = "earning-morning";
const AFTERNOON_ID = "earning-afternoon";

const cellNumber = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });

/**
 * Põe o cursor nas horas e rola até o formulário inteiro aparecer. O foco sozinho não basta: o
 * navegador não sabe da barra inferior do celular (a margem de rolagem do formulário dá o espaço dela).
 */
export function focusDayForm() {
  document.getElementById(MORNING_ID)?.focus({ preventScroll: true });
  document.getElementById(FORM_ID)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
}

/** Quanto mais ganho no dia, mais forte o verde (um tom só, três intensidades). */
function intensity(amount: number, max: number): string {
  if (amount <= max / 3) return "bg-good/15";
  return amount <= (max * 2) / 3 ? "bg-good/25" : "bg-good/40";
}

interface HoursFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}

function HoursField({ id, label, value, onChange }: HoursFieldProps) {
  /** Ao sair do campo, o texto vira "4h30": dá para conferir como foi entendido. */
  function handleBlur() {
    const minutes = parseHoursInput(value);
    if (value.trim() !== "" && minutes !== null) onChange(formatHours(minutes));
  }

  return (
    <div className="min-w-0 flex-1">
      <label htmlFor={id} className="mb-0.5 block text-[11px] text-muted">
        {label}
      </label>
      <Input
        id={id}
        inputMode="decimal"
        autoComplete="off"
        placeholder="0h"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onFocus={(event) => event.target.select()}
        onBlur={handleBlur}
        className="money font-bold"
      />
    </div>
  );
}

interface EarningFormProps {
  day: EarningDay;
  today: string;
  earnings: CycleEarnings;
  hourlyRate: number;
}

/** Um período sem horas fica em branco no campo. */
function fieldValue(minutes: number | undefined): string {
  return minutes ? formatHours(minutes) : "";
}

/** Lançamento do dia escolhido: as horas da manhã e da tarde; o valor é calculado. */
function EarningForm({ day, today, earnings, hourlyRate }: EarningFormProps) {
  const [morning, setMorning] = useState(fieldValue(day.hours?.morning));
  const [afternoon, setAfternoon] = useState(fieldValue(day.hours?.afternoon));
  const [error, setError] = useState<string | undefined>();
  const { date, planned } = day;

  const morningMinutes = parseHoursInput(morning);
  const afternoonMinutes = parseHoursInput(afternoon);
  const typed =
    morningMinutes !== null && afternoonMinutes !== null
      ? { morning: morningMinutes, afternoon: afternoonMinutes }
      : null;
  const typedTotal = typed ? typed.morning + typed.afternoon : 0;

  /** Grava o dia e conta o que aconteceu com o previsto do mês. */
  function save(hours: WorkedHours) {
    const result = setDailyHoursAction({ date, ...hours }, today);
    if (result.error) {
      setError(result.error);
      return;
    }
    setError(undefined);
    const total = hours.morning + hours.afternoon;
    const amount = incomeService.getHoursValue(hours, hourlyRate);
    const forecast = round2(earnings.forecast - (day.amount ?? planned) + amount);
    const change = round2(forecast - earnings.forecast);
    const effect =
      change === 0 ? "" : ` (${change > 0 ? "+" : "−"}${formatCurrencyBRL(Math.abs(change))})`;
    const entry = total === 0 ? "Sem trabalho" : `${formatHours(total)} (${formatCurrencyBRL(amount)})`;
    toast.success(
      `${entry} em ${dayMonthLabel(date)} · previsto de ${monthName(earnings.month)}: ${formatCurrencyBRL(forecast)}${effect}.`
    );
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!typed) {
      setError("Não entendi as horas. Use 4, 4:30, 430 ou 4,5.");
      return;
    }
    if (typedTotal === 0) {
      setError("Informe as horas ou use “Não trabalhei”.");
      return;
    }
    save(typed);
  }

  function handleRemove() {
    const result = removeDailyEarningAction(date);
    const { previous } = result;
    if (previous === undefined) {
      setError(result.error);
      return;
    }
    toast(`Lançamento de ${dayMonthLabel(date)} apagado.`, {
      action: {
        label: "Desfazer",
        onClick: () => {
          const undone = restoreDailyEarningAction(date, previous);
          if (undone.error) toast.error(undone.error);
        },
      },
    });
  }

  /** A linha sob os campos: quanto as horas digitadas rendem ou, sem elas, a situação do dia. */
  function describeDay() {
    if (typed && typedTotal > 0) {
      return (
        <>
          {formatHours(typedTotal)} ={" "}
          <span className="money text-[13px] font-bold text-ink">
            {formatCurrencyBRL(incomeService.getHoursValue(typed, hourlyRate))}
          </span>
        </>
      );
    }
    if (day.amount === 0) return "Marcado como não trabalhado.";
    if (day.amount !== null && !day.hours) {
      return `Lançado em valor: ${formatCurrencyBRL(day.amount)}. Informe as horas para substituir.`;
    }
    return planned > 0
      ? `Previsto para o dia: ${formatCurrencyBRL(planned)}`
      : "Fim de semana: o que lançar entra como extra.";
  }

  return (
    <form
      id={FORM_ID}
      onSubmit={handleSubmit}
      noValidate
      className="scroll-mb-24 border-t border-line pt-3 sm:scroll-mb-4"
    >
      <p className="mb-1 flex items-center gap-2 text-[12px] font-medium text-muted">
        Horas trabalhadas · {dayLabel(date)}
        {date === today && <Badge className="py-0">hoje</Badge>}
      </p>
      <div className="flex items-end gap-2">
        <HoursField id={MORNING_ID} label="Manhã" value={morning} onChange={setMorning} />
        <HoursField id={AFTERNOON_ID} label="Tarde" value={afternoon} onChange={setAfternoon} />
        <Button type="submit">Salvar</Button>
      </div>
      <div className="mt-1.5 flex flex-wrap items-center gap-x-1 gap-y-1">
        <p aria-live="polite" className="mr-auto text-[11.5px] text-muted">
          {describeDay()}
        </p>
        {day.amount !== 0 && planned > 0 && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="px-2"
            onClick={() => save({ morning: 0, afternoon: 0 })}
          >
            Não trabalhei
          </Button>
        )}
        {day.amount !== null && (
          <Button type="button" variant="ghost" size="sm" className="px-2" onClick={handleRemove}>
            Apagar
          </Button>
        )}
      </div>
      {error && (
        <p role="alert" className="mt-1.5 text-[12px] text-bad">
          {error}
        </p>
      )}
    </form>
  );
}

const arrowClass =
  "flex h-8 w-8 flex-none cursor-pointer items-center justify-center rounded-md text-ink transition-colors hover:bg-ink/5";

/** O texto de baixo da casa: o lançado, "folga" ou, apagado, o que está previsto. */
function cellValue({ amount, planned }: EarningDay): string {
  if (amount === 0) return "folga";
  if (amount !== null) return cellNumber.format(amount);
  return planned > 0 ? cellNumber.format(planned) : "";
}

/** Calendário do ciclo (26 a 25): mostra o ganho de cada dia e é por onde se lança. */
export function EarningsCalendar(props: EarningsCalendarProps) {
  const { earnings, hourlyRate, today, selectedDate, onSelectDate, onPayMonthChange, className } = props;
  const { month, days, start, end } = earnings;
  const max = Math.max(0, ...days.map((day) => day.amount ?? 0));
  const leadingBlanks = weekdayOfDate(start);
  const selected = days.find((day) => day.date === selectedDate);

  function pick(date: string) {
    onSelectDate(date);
    // Depois de o formulário do dia aparecer, o cursor já vai para as horas.
    requestAnimationFrame(focusDayForm);
  }

  return (
    <Card id="ganhos" className={cn("flex flex-col", className)}>
      <CardHeader title={`ganhos · salário de ${monthName(month)}`} />

      <div className="-mt-1.5 mb-2 flex items-center justify-between">
        <button
          type="button"
          className={cn(arrowClass, "-ml-2")}
          onClick={() => onPayMonthChange(shiftMonth(month, -1))}
          aria-label="Salário anterior"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <p aria-live="polite" className="text-[12.5px] font-semibold text-ink">
          {dayMonthLabel(start)} a {dayMonthLabel(end)}
        </p>
        <button
          type="button"
          className={cn(arrowClass, "-mr-2")}
          onClick={() => onPayMonthChange(shiftMonth(month, 1))}
          aria-label="Próximo salário"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1">
        {WEEKDAY_NAMES.map((name) => (
          <span key={name} className="text-center text-[10px] text-muted" title={name}>
            {name.slice(0, 3).toLowerCase()}
          </span>
        ))}
        {Array.from({ length: leadingBlanks }, (_, index) => (
          <span key={`blank-${index}`} />
        ))}
        {days.map((day, index) => {
          const disabled = day.date > today;
          const isSelected = !disabled && day.date === selectedDate;
          const worked = day.amount !== null && day.amount > 0;
          // Dia útil que passou sem lançamento: ainda conta no previsto, mas pede atenção.
          const pending = day.date < today && day.amount === null && day.planned > 0;
          return (
            <button
              key={day.date}
              type="button"
              disabled={disabled}
              onClick={() => pick(day.date)}
              aria-pressed={isSelected}
              aria-label={`${dayLabel(day.date)}: ${
                day.amount === null
                  ? day.planned > 0
                    ? `sem lançamento, previsto ${formatCurrencyBRL(day.planned)}`
                    : "sem lançamento"
                  : day.amount === 0
                    ? "não trabalhou"
                    : formatCurrencyBRL(day.amount)
              }`}
              className={cn(
                "flex h-10 min-w-0 flex-col items-center justify-center rounded-md border transition-colors",
                disabled ? "cursor-default border-transparent" : "cursor-pointer",
                worked && cn("border-transparent", intensity(day.amount ?? 0, max)),
                day.amount === 0 && "border-transparent bg-ink/8",
                day.amount === null && !disabled && "border-line hover:border-ink/40",
                pending && "border-dashed border-ink/30",
                day.date === today && "border-solid border-ink/50",
                isSelected && "border-solid border-ink ring-1 ring-ink"
              )}
            >
              <span className={cn("text-[10px] leading-none", disabled ? "text-faint" : "text-muted")}>
                {index === 0 || day.day === 1 ? dayMonthLabel(day.date) : day.day}
              </span>
              <span
                className={cn(
                  "money mt-0.5 h-3 max-w-full truncate px-0.5 text-[11.5px] leading-none",
                  worked ? "font-bold text-ink" : "font-normal text-muted"
                )}
              >
                {cellValue(day)}
              </span>
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-[11px] text-muted">
        Em cinza, o previsto. Borda tracejada: dia útil sem lançamento.
      </p>

      <div className="mt-auto pt-3">
        {selected && selected.date <= today ? (
          // A `key` recomeça o formulário ao trocar de dia ou quando o que está salvo muda.
          <EarningForm
            key={`${selected.date}:${selected.amount ?? ""}:${selected.hours?.morning}:${selected.hours?.afternoon}`}
            day={selected}
            today={today}
            earnings={earnings}
            hourlyRate={hourlyRate}
          />
        ) : (
          <p className="border-t border-line pt-3 text-[12px] text-muted">
            Os dias abrem para lançamento quando chegarem.
          </p>
        )}
      </div>
    </Card>
  );
}
