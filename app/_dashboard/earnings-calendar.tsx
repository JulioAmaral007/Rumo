"use client";

import { useState } from "react";
import { CalendarDays, TriangleAlert } from "lucide-react";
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
import { MAX_DAY_MINUTES, formatHours, parseHoursInput } from "@/lib/hours";
import { WEEKDAY_NAMES, dayLabel, dayMonthLabel, monthName, shiftMonth, weekdayOfDate } from "@/lib/month";
import { cn, formatCurrencyBRL, round2 } from "@/lib/utils";
import * as incomeService from "@/services/income.service";
import type { CycleEarnings, EarningDay, WorkedHours } from "@/types/income";

interface EarningsCalendarProps {
  earnings: CycleEarnings;
  /** É com ele que as horas lançadas viram o valor do dia. */
  hourlyRate: number;
  /** A jornada combinada, lançada de um toque pelo "Dia normal". */
  hoursPerDay: number;
  /** "YYYY-MM-DD" de hoje. */
  today: string;
  selectedDate: string;
  onSelectDate: (date: string) => void;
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
    <div className="min-w-0 flex-[1_1_96px]">
      <label htmlFor={id} className="mb-1.5 block text-[13px] text-muted">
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
        wrapperClassName="bg-surface"
        className="money font-semibold"
      />
    </div>
  );
}

interface EarningFormProps {
  day: EarningDay;
  today: string;
  earnings: CycleEarnings;
  hourlyRate: number;
  hoursPerDay: number;
}

/** Um período sem horas fica em branco no campo. */
function fieldValue(minutes: number | undefined): string {
  return minutes ? formatHours(minutes) : "";
}

/** Lançamento do dia escolhido: as horas da manhã e da tarde; o valor é calculado. */
function EarningForm({ day, today, earnings, hourlyRate, hoursPerDay }: EarningFormProps) {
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
  const normalDay = incomeService.getNormalDayHours(hoursPerDay);
  // Só em dia sem horas: num já lançado, um toque apagaria o que foi digitado.
  const canFillNormal = day.amount === null || day.amount === 0;

  /** Grava o dia e conta o que aconteceu com o previsto do mês. */
  async function save(hours: WorkedHours) {
    setError(undefined);
    const result = await setDailyHoursAction({ date, ...hours }, today);
    // Por aviso: o formulário é recriado assim que o dia muda na tela.
    if (result.error) {
      toast.error(result.error);
      return;
    }
    const total = hours.morning + hours.afternoon;
    const amount = incomeService.getHoursValue(hours, hourlyRate);
    const forecast = round2(earnings.forecast - (day.amount ?? planned) + amount);
    const change = round2(forecast - earnings.forecast);
    // Num mês sem salário não havia previsto na tela para comparar.
    const effect =
      earnings.isUnknown || change === 0 ? "" : ` (${change > 0 ? "+" : "−"}${formatCurrencyBRL(Math.abs(change))})`;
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

  async function handleRemove() {
    const { previous, error: removeError } = await removeDailyEarningAction(date);
    if (previous === undefined) {
      if (removeError) toast.error(removeError);
      return;
    }
    toast(`Lançamento de ${dayMonthLabel(date)} apagado.`, {
      action: {
        label: "Desfazer",
        onClick: async () => {
          const undone = await restoreDailyEarningAction(date, previous);
          if (undone.error) toast.error(undone.error);
        },
      },
    });
  }

  /** A linha sob os campos: quanto as horas digitadas rendem ou, sem elas, a situação do dia. */
  function describeDay() {
    // Acima do limite não há valor a prometer: o dia não pode ser salvo.
    if (typedTotal > MAX_DAY_MINUTES) return "Um dia tem no máximo 24 horas.";
    if (typed && typedTotal > 0) {
      return (
        <>
          {formatHours(typedTotal)} ={" "}
          <span className="money text-[14px] font-semibold text-ink">
            {formatCurrencyBRL(incomeService.getHoursValue(typed, hourlyRate))}
          </span>
        </>
      );
    }
    if (day.amount === 0) return "Marcado como não trabalhado.";
    if (day.amount !== null && !day.hours) {
      return `Lançado em valor: ${formatCurrencyBRL(day.amount)}. Informe as horas para substituir.`;
    }
    if (earnings.isUnknown) return "Sem lançamento neste dia.";
    return planned > 0
      ? `Previsto para o dia: ${formatCurrencyBRL(planned)}`
      : "Fim de semana: o que lançar entra como extra.";
  }

  return (
    <form
      id={FORM_ID}
      onSubmit={handleSubmit}
      noValidate
      className="scroll-mb-24 rounded-[20px] bg-sunken p-4 sm:scroll-mb-4 sm:p-[18px]"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2.5">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted">
          <span>
            Horas trabalhadas · <span className="font-semibold text-ink">{dayLabel(date)}</span>
          </span>
          {date === today && <Badge className="h-5 px-2 text-[11px]">hoje</Badge>}
        </p>
        {/* Acima dos campos: continua à vista com o teclado do celular aberto. */}
        {canFillNormal && (
          <Button type="button" variant="outline" onClick={() => save(normalDay)} className="bg-surface">
            Dia normal ({formatHours(normalDay.morning + normalDay.afternoon)})
          </Button>
        )}
      </div>
      <div className="flex flex-wrap items-end gap-2.5">
        <HoursField id={MORNING_ID} label="Manhã" value={morning} onChange={setMorning} />
        <HoursField id={AFTERNOON_ID} label="Tarde" value={afternoon} onChange={setAfternoon} />
        <Button type="submit" size="lg" className="flex-[1_0_auto] sm:flex-none">
          Salvar
        </Button>
      </div>
      <p aria-live="polite" className="mt-3 text-[13px] text-muted">
        {describeDay()}
      </p>
      {((day.amount !== 0 && planned > 0) || day.amount !== null) && (
        <div className="-ml-3 mt-1 flex flex-wrap gap-x-1">
          {day.amount !== 0 && planned > 0 && (
            <Button type="button" variant="ghost" size="sm" onClick={() => save({ morning: 0, afternoon: 0 })}>
              Não trabalhei
            </Button>
          )}
          {day.amount !== null && (
            <Button type="button" variant="ghost" size="sm" onClick={handleRemove}>
              Apagar
            </Button>
          )}
        </div>
      )}
      {error && (
        <p role="alert" className="mt-2 text-[13px] text-bad">
          {error}
        </p>
      )}
    </form>
  );
}

/** O texto de baixo da casa: o lançado, "folga" ou, apagado, o que está previsto. */
function cellValue({ amount, planned }: EarningDay): string {
  if (amount === 0) return "folga";
  if (amount !== null) return cellNumber.format(amount);
  return planned > 0 ? cellNumber.format(planned) : "";
}

/**
 * Num ciclo já fechado, os dias úteis sem lançamento continuam contando como previsto: a sobra
 * depende deles. Diz quantos são, quanto valem e leva ao primeiro.
 */
function PendingDaysNotice({ earnings, onLogDay }: { earnings: CycleEarnings; onLogDay: (date: string) => void }) {
  const { days, pendingDays, forecast, total } = earnings;
  const first = days.find((day) => day.amount === null && day.planned > 0);
  if (!first) return null;
  const one = pendingDays === 1;

  return (
    <div className="mt-4 flex flex-wrap items-center gap-3 rounded-[18px] border border-dashed border-bad/55 bg-bad/8 px-4 py-3.5">
      <TriangleAlert className="h-5 w-5 flex-none text-bad" aria-hidden />
      <p className="min-w-0 flex-[1_1_180px] text-[13px] text-muted">
        <span className="font-semibold text-ink">
          Ciclo fechado, {pendingDays} {one ? "dia" : "dias"} sem lançamento.
        </span>{" "}
        {one ? "Ele entra" : "Eles entram"} no previsto: {formatCurrencyBRL(round2(forecast - total))}.
      </p>
      <Button variant="outline" onClick={() => onLogDay(first.date)}>
        Lançar
      </Button>
    </div>
  );
}

/** Calendário do ciclo (26 a 25) do mês escolhido no topo: o ganho de cada dia, e por onde se lança. */
export function EarningsCalendar(props: EarningsCalendarProps) {
  const { earnings, hourlyRate, hoursPerDay, today, selectedDate, onSelectDate, className } = props;
  const { month, days, start, end, isUnknown, openDays, pendingDays } = earnings;
  // Do dia 26 em diante, hoje já é do ciclo seguinte ao que está na tela.
  const todayPayMonth = incomeService.getPayMonth(today);
  const isTodayNext = end < today && todayPayMonth === shiftMonth(month, 1);
  // A casa cheia é um dia normal: dali para cima, o dia fica todo pintado.
  const full = Math.max(1, ...days.map((day) => day.planned));
  const leadingBlanks = weekdayOfDate(start);
  const selected = days.find((day) => day.date === selectedDate);

  function pick(date: string) {
    onSelectDate(date);
    // Depois de o formulário do dia aparecer, o cursor já vai para as horas.
    requestAnimationFrame(focusDayForm);
  }

  return (
    <Card id="ganhos" className={cn("flex flex-col", className)}>
      <CardHeader
        icon={CalendarDays}
        title="Ganhos"
        aside={`salário de ${monthName(month)} · ${dayMonthLabel(start)} a ${dayMonthLabel(end)}`}
      />

      <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
        {WEEKDAY_NAMES.map((name) => (
          <span key={name} className="eyebrow mb-1 text-center tracking-[0.04em]" title={name}>
            {name.slice(0, 3).toLowerCase()}
          </span>
        ))}
        {Array.from({ length: leadingBlanks }, (_, index) => (
          <span key={`blank-${index}`} />
        ))}
        {days.map((day, index) => {
          // Sem salário no mês, não há previsto para mostrar nos dias.
          const planned = isUnknown ? 0 : day.planned;
          const disabled = day.date > today;
          const isSelected = !disabled && day.date === selectedDate;
          const isToday = day.date === today;
          const worked = day.amount !== null && day.amount > 0;
          const complete = worked && (day.amount ?? 0) >= full;
          const isOff = day.amount === 0;
          // Dia útil sem lançamento: entra no previsto.
          const expected = day.amount === null && planned > 0;
          // Já passou e segue sem lançamento: pede atenção, ao contrário do que ainda vai chegar.
          const late = expected && day.date < today;
          return (
            <button
              key={day.date}
              type="button"
              disabled={disabled}
              onClick={() => pick(day.date)}
              aria-pressed={isSelected}
              aria-label={`${dayLabel(day.date)}: ${
                day.amount === null
                  ? planned > 0
                    ? `${late ? "já passou, " : ""}sem lançamento, previsto ${formatCurrencyBRL(planned)}`
                    : "sem lançamento"
                  : day.amount === 0
                    ? "não trabalhou"
                    : formatCurrencyBRL(day.amount)
              }`}
              className={cn(
                "relative flex h-[52px] min-w-0 flex-col items-start justify-between overflow-hidden rounded-[12px] border border-transparent px-1 py-1.5 text-left transition-colors sm:h-[58px] sm:rounded-[14px] sm:px-2 sm:py-[7px]",
                disabled ? "cursor-default" : "cursor-pointer hover:border-muted",
                worked && "border-lime-line bg-sunken",
                isOff && "border-line bg-sunken",
                expected && cn("border-dashed", disabled ? "border-ink/18" : "border-ink/35"),
                late && "border-bad/70 bg-bad/10",
                isUnknown && day.amount === null && !disabled && "border-line",
                isSelected && "border-solid border-ink ring-1 ring-ink"
              )}
            >
              {worked && (
                <span
                  aria-hidden
                  className={cn("motion-size absolute inset-x-0 bottom-0", complete ? "bg-cell-full" : "bg-cell-fill")}
                  style={{ height: `${Math.min(100, ((day.amount ?? 0) / full) * 100)}%` }}
                />
              )}
              {/* O ponto repete o âmbar com uma forma. */}
              {late && <span aria-hidden className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-bad" />}
              <span
                className={cn(
                  "relative whitespace-nowrap text-[10px] leading-none sm:text-[11px]",
                  worked ? "text-ink" : isOff ? "text-muted" : "text-faint",
                  isToday && "font-bold text-ink underline underline-offset-2",
                  complete && "text-on-lime"
                )}
              >
                {index === 0 || day.day === 1 ? dayMonthLabel(day.date) : day.day}
              </span>
              <span
                className={cn(
                  "money relative max-w-full truncate font-semibold leading-none",
                  isOff ? "text-[11px] sm:text-[12px]" : "text-[12px] sm:text-[13px]",
                  worked ? "text-ink" : isOff ? "text-muted" : "text-faint",
                  complete && "text-on-lime"
                )}
              >
                {cellValue({ ...day, planned })}
              </span>
            </button>
          );
        })}
      </div>

      {isUnknown ? (
        <p className="mt-3.5 text-[13px] text-muted">Sem salário lançado neste mês. Toque num dia para lançar.</p>
      ) : (
        <ul className="mt-3.5 flex flex-wrap gap-x-4 gap-y-2 text-[12.5px] text-muted">
          <li className="flex items-center gap-2">
            <span
              className="h-3.5 w-3.5 flex-none rounded-[5px] border border-lime-line bg-cell-fill"
              aria-hidden
            />
            Lançado (altura = valor do dia)
          </li>
          <li className="flex items-center gap-2">
            <span className="h-3.5 w-3.5 flex-none rounded-[5px] border border-lime-line bg-cell-full" aria-hidden />
            Dia completo
          </li>
          {pendingDays > 0 && (
            <li className="flex items-center gap-2">
              <span
                className="relative h-3.5 w-3.5 flex-none rounded-[5px] border border-dashed border-bad/70 bg-bad/10"
                aria-hidden
              >
                <span className="absolute top-0.5 right-0.5 h-1 w-1 rounded-full bg-bad" />
              </span>
              Já passou, sem lançamento
            </li>
          )}
          {openDays > pendingDays && (
            <li className="flex items-center gap-2">
              <span className="h-3.5 w-3.5 flex-none rounded-[5px] border border-dashed border-ink/40" aria-hidden />
              Previsto, dia útil a lançar
            </li>
          )}
        </ul>
      )}

      {!isUnknown && end < today && pendingDays > 0 && <PendingDaysNotice earnings={earnings} onLogDay={pick} />}

      {isTodayNext && (
        <p className="mt-3 rounded-[18px] bg-sunken px-4 py-3.5 text-[13px] text-ink">
          Hoje, {dayMonthLabel(today)}, já entra no salário de {monthName(todayPayMonth)}. Para lançar, avance o mês no
          topo.
        </p>
      )}

      <div className="mt-auto pt-5">
        {selected && selected.date <= today ? (
          // A `key` recomeça o formulário ao trocar de dia ou quando o que está salvo muda.
          <EarningForm
            key={`${selected.date}:${selected.amount ?? ""}:${selected.hours?.morning}:${selected.hours?.afternoon}`}
            day={selected}
            today={today}
            earnings={earnings}
            hourlyRate={hourlyRate}
            hoursPerDay={hoursPerDay}
          />
        ) : (
          <p className="rounded-[20px] bg-sunken p-[18px] text-[13px] text-muted">
            Os dias abrem para lançamento quando chegarem.
          </p>
        )}
      </div>
    </Card>
  );
}
