"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "sonner";

import { removeDailyEarningAction, setDailyEarningAction } from "@/actions/income.actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { CurrencyInput } from "@/components/ui/currency-input";
import { WEEKDAY_NAMES, dayLabel, dayMonthLabel, monthName, shiftMonth, weekdayOfDate } from "@/lib/month";
import { cn, formatCurrencyBRL, parseCurrencyInput, round2 } from "@/lib/utils";
import type { CycleEarnings, EarningDay } from "@/types/income";
import type { MonthKey } from "@/types/month";

interface EarningsCalendarProps {
  earnings: CycleEarnings;
  /** "YYYY-MM-DD" de hoje. */
  today: string;
  selectedDate: string;
  onSelectDate: (date: string) => void;
  /** Troca o salário (ciclo) mostrado no calendário e no acumulado. */
  onPayMonthChange: (month: MonthKey) => void;
  className?: string;
}

const INPUT_ID = "earning-amount";

const cellNumber = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });

/** Quanto mais ganho no dia, mais forte o verde (um tom só, três intensidades). */
function intensity(amount: number, max: number): string {
  if (amount <= max / 3) return "bg-good/15";
  return amount <= (max * 2) / 3 ? "bg-good/25" : "bg-good/40";
}

interface EarningFormProps {
  day: EarningDay;
  today: string;
  earnings: CycleEarnings;
}

/** Lançamento do dia escolhido: digitar o valor e apertar Enter. */
function EarningForm({ day, today, earnings }: EarningFormProps) {
  const [digits, setDigits] = useState(day.amount ? String(Math.round(day.amount * 100)) : "");
  const [error, setError] = useState<string | undefined>();
  const { date, planned } = day;

  /** Grava o dia e conta o que aconteceu com o previsto do mês. */
  function save(amount: number) {
    const result = setDailyEarningAction({ date, amount }, today);
    if (result.error) {
      setError(result.error);
      return;
    }
    setError(undefined);
    const forecast = round2(earnings.forecast - (day.amount ?? planned) + amount);
    const change = round2(forecast - earnings.forecast);
    const effect =
      change === 0 ? "" : ` (${change > 0 ? "+" : "−"}${formatCurrencyBRL(Math.abs(change))})`;
    toast.success(
      `${amount === 0 ? "Sem trabalho" : formatCurrencyBRL(amount)} em ${dayMonthLabel(date)} · previsto de ${monthName(earnings.month)}: ${formatCurrencyBRL(forecast)}${effect}.`
    );
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const amount = parseCurrencyInput(digits);
    if (amount <= 0) {
      setError("Informe o valor do dia ou use “Não trabalhei”.");
      return;
    }
    save(amount);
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
          const undone = setDailyEarningAction({ date, amount: previous }, today);
          if (undone.error) toast.error(undone.error);
        },
      },
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="border-t border-line pt-3">
      <label htmlFor={INPUT_ID} className="mb-1 flex items-center gap-2 text-[12px] font-medium text-muted">
        Quanto você ganhou · {dayLabel(date)}
        {date === today && <Badge className="py-0">hoje</Badge>}
      </label>
      <div className="flex gap-2">
        <CurrencyInput
          id={INPUT_ID}
          value={digits}
          onValueChange={setDigits}
          wrapperClassName="min-w-0 flex-1"
          className="money font-bold"
        />
        <Button type="submit">Salvar</Button>
      </div>
      <div className="mt-1.5 flex flex-wrap items-center gap-x-1 gap-y-1">
        <p className="mr-auto text-[11.5px] text-muted">
          {day.amount === 0
            ? "Marcado como não trabalhado."
            : planned > 0
              ? `Previsto para o dia: ${formatCurrencyBRL(planned)}`
              : "Fim de semana: o que lançar entra como extra."}
        </p>
        {day.amount !== 0 && planned > 0 && (
          <Button type="button" variant="ghost" size="sm" className="px-2" onClick={() => save(0)}>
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
  const { earnings, today, selectedDate, onSelectDate, onPayMonthChange, className } = props;
  const { month, days, start, end } = earnings;
  const max = Math.max(0, ...days.map((day) => day.amount ?? 0));
  const leadingBlanks = weekdayOfDate(start);
  const selected = days.find((day) => day.date === selectedDate);

  function pick(date: string) {
    onSelectDate(date);
    // Depois de o formulário do dia aparecer, o cursor já vai para o valor.
    requestAnimationFrame(() => document.getElementById(INPUT_ID)?.focus());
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
          // A `key` recomeça o formulário ao trocar de dia ou quando o valor salvo muda.
          <EarningForm
            key={`${selected.date}:${selected.amount ?? ""}`}
            day={selected}
            today={today}
            earnings={earnings}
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
