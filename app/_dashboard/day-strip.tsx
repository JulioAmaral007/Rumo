"use client";

import type { CSSProperties } from "react";

import { WEEKDAY_NAMES, dayLabel, weekdayOfDate } from "@/lib/month";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import * as incomeService from "@/services/income.service";
import type { CycleRecovery, EarningDay } from "@/types/income";

import { useDraftHours } from "./draft-hours";
import { LiveTodayFill } from "./live-today-fill";

interface DayStripProps {
  days: EarningDay[];
  /** "YYYY-MM-DD" de hoje. */
  today: string;
  selectedDate: string;
  onSelectDate: (date: string) => void;
  hourlyRate: number;
  recovery: CycleRecovery;
  /** Mês passado sem lançamento: não há previsto para mostrar. */
  isUnknown: boolean;
}

const cellNumber = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });

/** A faixa da casa (0 a 1, de baixo para cima) que o número ocupa. */
const VALUE_SPAN = { from: 0.1, to: 0.34 };
/** Texto cortado pela borda do recuperado: nenhuma cor serve para os dois lados, então ele ganha um fundo próprio. */
const EDGE_TEXT = "mx-auto rounded-[3px] bg-surface px-0.5 text-ink";

/** A cor do número, conforme o que está atrás dele: o ganho, o recuperado ou a casa vazia. */
function valueTone(earnedShare: number, recoveredShare: number): string {
  const { from, to } = VALUE_SPAN;
  const recoveredTop = earnedShare + recoveredShare;
  if (recoveredShare > 0 && recoveredTop > from && earnedShare < to) {
    return earnedShare <= from && recoveredTop >= to ? "text-on-cell-recovered" : EDGE_TEXT;
  }
  return earnedShare >= to ? "text-on-lime" : "text-ink";
}

/**
 * Um quadrado por dia do ciclo, em uma linha só (em card estreito, em semanas): é onde se escolhe o dia a lançar
 * ou, nos que ainda vêm, a folgar.
 * Cheio tem um dia normal ou mais, o de borda grossa é hoje e os tracejados faltam lançar.
 */
export function DayStrip(props: DayStripProps) {
  const { days, today, selectedDate, onSelectDate, hourlyRate, recovery, isUnknown } = props;
  // Horas digitadas ou do cronômetro parado, ainda sem salvar: a casa de hoje as trata como lançadas.
  const draft = useDraftHours();
  // A casa cheia é um dia normal: dali para cima, o dia fica todo pintado.
  const full = Math.max(1, ...days.map((day) => day.planned));

  return (
    <div className="@container flex flex-col gap-1.5">
      <div aria-hidden className="grid grid-cols-7 gap-1 text-center text-[11px] text-faint @xl:hidden">
        {WEEKDAY_NAMES.map((name) => (
          <span key={name}>{name.slice(0, 3).toLowerCase()}</span>
        ))}
      </div>
      <div
        className="grid grid-cols-7 gap-x-1 gap-y-1.5 @xl:gap-x-[3px] @xl:[grid-template-columns:repeat(var(--count),minmax(0,1fr))]"
        style={{ "--count": days.length, "--first": weekdayOfDate(days[0].date) + 1 } as CSSProperties}
      >
        {days.map((savedDay, index) => {
          const day =
            draft && draft.date === savedDay.date && savedDay.date === today
              ? { ...savedDay, amount: incomeService.getHoursValue(draft.hours, hourlyRate) }
              : savedDay;
          const planned = isUnknown ? 0 : day.planned;
          // Um dia que ainda vem só abre se dá para marcar (ou desmarcar) a folga dele.
          const disabled = day.date > today && day.planned <= 0 && !day.isTimeOff;
          const isToday = day.date === today;
          const isSelected = !disabled && day.date === selectedDate;
          const worked = day.amount !== null && day.amount > 0;
          const isOff = day.amount === 0 || (day.amount === null && day.holiday !== null);
          const expected = day.amount === null && planned > 0;
          const late = expected && day.date < today;
          const earnedShare = (day.amount ?? 0) / full;
          const recovered = recovery.byDate[day.date] ?? 0;
          const complete = worked && earnedShare >= 1;
          const value = worked ? cellNumber.format(day.amount ?? 0) : isToday && expected ? "+" : isOff && !day.holiday ? "–" : "";
          const valueClassName = cn(
            "absolute inset-x-0 bottom-[5px] text-center text-[11px] leading-none font-bold tracking-[-0.03em] whitespace-nowrap @xl:hidden @[44rem]:block @[44rem]:text-[12px]",
            worked || recovered > 0 ? valueTone(earnedShare, recovered / full) : "text-ink"
          );
          // Sem largura para todos os dias, ficam os que orientam.
          const isMarker = index === 0 || index === days.length - 1 || index % 5 === 0 || isToday || isSelected;

          return (
            <button
              key={day.date}
              type="button"
              disabled={disabled}
              onClick={() => onSelectDate(day.date)}
              aria-pressed={isSelected}
              title={day.isTimeOff ? "Folga planejada" : (day.holiday ?? undefined)}
              aria-label={`${dayLabel(day.date)}: ${
                day.amount === null
                  ? planned > 0
                    ? `${late ? "já passou, " : ""}sem lançamento, previsto ${formatCurrencyBRL(planned)}`
                    : day.holiday
                      ? `feriado, ${day.holiday}`
                      : "sem lançamento"
                  : day.amount === 0
                    ? day.isTimeOff
                      ? "folga planejada"
                      : "não trabalhou"
                    : formatCurrencyBRL(day.amount)
              }${recovered > 0 ? `, ${formatCurrencyBRL(recovered)} recuperado com extra` : ""}`}
              className={cn(
                "flex min-w-0 flex-col items-center gap-1 rounded-[7px] disabled:cursor-default",
                !disabled && "cursor-pointer",
                index === 0 && "[grid-column-start:var(--first)] @xl:[grid-column-start:auto]"
              )}
            >
              <span
                className={cn(
                  "relative block h-[48px] w-full overflow-hidden rounded-[7px] @xl:h-[52px]",
                  worked ? "bg-track" : !expected && "bg-sunken",
                  expected && !isToday && "border-[1.5px] border-dashed border-faint",
                  late && "border-bad bg-bad-soft",
                  isToday && !worked && "border-[2.5px] border-solid border-ink",
                  isSelected && !isToday && "ring-2 ring-ink ring-offset-1 ring-offset-surface"
                )}
              >
                {worked && (
                  <span
                    aria-hidden
                    className={cn("motion-size absolute inset-x-0 bottom-0", complete ? "bg-cell-full" : "bg-chart-soft")}
                    style={{ height: `${Math.min(100, earnedShare * 100)}%` }}
                  />
                )}
                {recovered > 0 && (
                  <span
                    aria-hidden
                    className="motion-size absolute inset-x-0 bg-cell-recovered"
                    style={{ bottom: `${earnedShare * 100}%`, height: `${Math.min(100, (recovered / full) * 100)}%` }}
                  />
                )}
                {/* Hoje enche junto com o cronômetro de "Lançar hoje". */}
                {isToday ? (
                  <LiveTodayFill
                    today={today}
                    hourlyRate={hourlyRate}
                    base={day.amount ?? 0}
                    full={full}
                    idleText={value}
                    valueClassName={valueClassName}
                  />
                ) : (
                  <span aria-hidden className={valueClassName}>
                    {value}
                  </span>
                )}
              </span>
              <span
                aria-hidden
                className={cn(
                  "text-[11px] leading-none whitespace-nowrap @xl:text-[12px]",
                  isToday ? "font-extrabold text-ink" : isSelected ? "font-bold text-ink" : "font-medium text-faint",
                  !isMarker && "@xl:invisible @[44rem]:visible"
                )}
              >
                {day.day}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
