"use client";

import { CalendarDays, TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { WEEKDAY_NAMES, dayLabel, dayMonthLabel, monthName, shiftMonth, weekdayOfDate } from "@/lib/month";
import { cn, formatCurrencyBRL, round2 } from "@/lib/utils";
import * as incomeService from "@/services/income.service";
import { getPayMonth } from "@/services/pay-cycle.service";
import type { CycleEarnings, EarningDay, PayCycleRules } from "@/types/income";

import { CalendarLegend } from "./calendar-legend";
import { focusDayForm } from "./earning-form";
import { useDraftHours } from "./draft-hours";
import { LiveTodayFill } from "./live-today-fill";

interface EarningsCalendarProps {
  earnings: CycleEarnings;
  hourlyRate: number;
  hoursPerDay: number;
  payCycle: PayCycleRules;
  /** "YYYY-MM-DD" de hoje. */
  today: string;
  selectedDate: string;
  onSelectDate: (date: string) => void;
  className?: string;
}

const cellNumber = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });

/** A faixa da casa (0 a 1, de baixo para cima) que o número do dia e o valor ocupam, com uma folga. */
const NUMBER_SPAN = { from: 0.64, to: 0.9 };
const VALUE_SPAN = { from: 0.1, to: 0.4 };
/** Texto cortado pela borda do recuperado: nenhuma cor serve para os dois lados, então ele ganha um fundo próprio. */
const EDGE_TEXT = "rounded-[3px] bg-surface text-ink shadow-[0_0_0_2px_var(--surface)]";

/** Não trabalhou: marcado como tal ou feriado sem lançamento. */
function isDayOff({ amount, holiday }: EarningDay): boolean {
  return amount === 0 || (amount === null && holiday !== null);
}

/** O texto de baixo da casa: o lançado, "folga" ou, apagado, o que está previsto. */
function cellValue(day: EarningDay): string {
  const { amount, planned } = day;
  if (isDayOff(day)) return "folga";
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

/** Calendário do ciclo do mês escolhido no topo: o ganho de cada dia, e por onde se lança. */
export function EarningsCalendar(props: EarningsCalendarProps) {
  const { earnings, payCycle, hourlyRate, hoursPerDay, today, selectedDate, onSelectDate, className } = props;
  const { month, days, start, end, isUnknown, pendingDays } = earnings;
  // Horas digitadas ou do cronômetro parado, ainda sem salvar: a casa de hoje as trata como lançadas (borda, cor, valor).
  const draft = useDraftHours();
  const recovery = incomeService.getRecovery(days);
  const catchUp = incomeService.getCatchUp(days, recovery, { hourlyRate, hoursPerDay }, today);
  // Depois do fechamento, hoje já é do ciclo seguinte ao que está na tela.
  const todayPayMonth = getPayMonth(today, payCycle);
  const isTodayNext = end < today && todayPayMonth === shiftMonth(month, 1);
  // A casa cheia é um dia normal: dali para cima, o dia fica todo pintado.
  const full = Math.max(1, ...days.map((day) => day.planned));
  const leadingBlanks = weekdayOfDate(start);
  const workdays = days.filter((day) => day.planned > 0);
  const workdayCount = workdays.length;
  const loggedCount = workdays.filter((day) => day.amount !== null).length;

  function pick(date: string) {
    onSelectDate(date);
    // O formulário do dia é o cartão "Lançar hoje": depois de ele abrir, o cursor já vai para as horas.
    requestAnimationFrame(focusDayForm);
  }

  return (
    <Card id="ganhos" className={cn("flex flex-col", className)}>
      <CardHeader
        variant="panel"
        icon={CalendarDays}
        title="Ganhos por dia"
        aside={`${dayMonthLabel(start)} a ${dayMonthLabel(end)}${isUnknown || workdayCount === 0 ? "" : ` · ${loggedCount} de ${workdayCount} dias úteis lançados`}`}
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
        {days.map((savedDay, index) => {
          const day =
            draft && draft.date === savedDay.date && savedDay.date === today
              ? { ...savedDay, amount: incomeService.getHoursValue(draft.hours, hourlyRate) }
              : savedDay;
          // Sem salário no mês, não há previsto para mostrar nos dias.
          const planned = isUnknown ? 0 : day.planned;
          const disabled = day.date > today;
          const isSelected = !disabled && day.date === selectedDate;
          const isToday = day.date === today;
          const worked = day.amount !== null && day.amount > 0;
          const complete = worked && (day.amount ?? 0) >= full;
          const isOff = isDayOff(day);
          // Quanto do que faltou neste dia o excedente de outros já cobre.
          const recovered = recovery.byDate[day.date] ?? 0;
          // O recuperado tem cor própria de texto: vale para o que cair sobre ele.
          const earnedShare = (day.amount ?? 0) / full;
          const recoveredTop = earnedShare + recovered / full;
          const recoveredText = ({ from, to }: { from: number; to: number }) => {
            if (recovered <= 0 || recoveredTop <= from || earnedShare >= to) return undefined;
            return earnedShare <= from && recoveredTop >= to ? "text-on-cell-recovered" : EDGE_TEXT;
          };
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
              title={day.holiday ?? undefined}
              aria-label={`${dayLabel(day.date)}: ${
                day.amount === null
                  ? planned > 0
                    ? `${late ? "já passou, " : ""}sem lançamento, previsto ${formatCurrencyBRL(planned)}`
                    : day.holiday
                      ? `feriado, ${day.holiday}`
                      : "sem lançamento"
                  : day.amount === 0
                    ? "não trabalhou"
                    : formatCurrencyBRL(day.amount)
              }${recovered > 0 ? `, ${formatCurrencyBRL(recovered)} recuperado com extra` : ""}`}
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
              {recovered > 0 && (
                <span
                  aria-hidden
                  className="motion-size absolute inset-x-0 bg-cell-recovered"
                  style={{
                    bottom: `${((day.amount ?? 0) / full) * 100}%`,
                    height: `${Math.min(100, (recovered / full) * 100)}%`,
                  }}
                />
              )}
              {/* O ponto repete o âmbar com uma forma. */}
              {late && <span aria-hidden className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-bad" />}
              <span
                className={cn(
                  "relative z-10 whitespace-nowrap text-[10px] leading-none sm:text-[11px]",
                  worked || recovered > 0 ? "text-ink" : isOff ? "text-muted" : "text-faint",
                  isToday && "font-bold text-ink underline underline-offset-2",
                  complete && "text-on-lime",
                  recoveredText(NUMBER_SPAN)
                )}
              >
                {index === 0 || day.day === 1 ? dayMonthLabel(day.date) : day.day}
              </span>
              {(() => {
                const valueClassName = cn(
                  "money relative max-w-full truncate font-semibold leading-none",
                  isOff ? "text-[11px] sm:text-[12px]" : "text-[12px] sm:text-[13px]",
                  worked || recovered > 0 ? "text-ink" : isOff ? "text-muted" : "text-faint",
                  complete && "text-on-lime",
                  recoveredText(VALUE_SPAN)
                );
                const idleText = cellValue({ ...day, planned });
                // Hoje enche junto com o cronômetro de "Lançar hoje".
                return isToday ? (
                  <LiveTodayFill
                    today={today}
                    hourlyRate={hourlyRate}
                    base={day.amount ?? 0}
                    full={full}
                    idleText={idleText}
                    valueClassName={valueClassName}
                  />
                ) : (
                  <span className={valueClassName}>{idleText}</span>
                );
              })()}
            </button>
          );
        })}
      </div>

      {isUnknown ? (
        <p className="mt-3.5 text-[13px] text-muted">Sem salário lançado neste mês. Toque num dia para lançar.</p>
      ) : (
        <CalendarLegend earnings={earnings} recovery={recovery} catchUp={catchUp} hoursPerDay={hoursPerDay} />
      )}

      {!isUnknown && end < today && pendingDays > 0 && <PendingDaysNotice earnings={earnings} onLogDay={pick} />}

      {isTodayNext && (
        <p className="mt-3 rounded-[18px] bg-sunken px-4 py-3.5 text-[13px] text-ink">
          Hoje, {dayMonthLabel(today)}, já entra no salário de {monthName(todayPayMonth)}. Para lançar, avance o mês no
          topo.
        </p>
      )}
    </Card>
  );
}
