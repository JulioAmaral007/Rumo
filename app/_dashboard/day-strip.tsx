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
/** Texto sobre as listras do recuperado: nenhuma cor serve para as duas, então ele ganha um fundo próprio. */
const EDGE_TEXT = "mx-auto rounded-[3px] bg-surface px-0.5 text-ink";

/** A cor do número, conforme o que está atrás dele: o ganho, o recuperado ou a casa vazia. */
function valueTone(earnedShare: number, recoveredShare: number): string {
  const { from, to } = VALUE_SPAN;
  const recoveredTop = earnedShare + recoveredShare;
  if (recoveredShare > 0 && recoveredTop > from && earnedShare < to) return EDGE_TEXT;
  return earnedShare >= to ? "text-on-lime" : "text-ink";
}

/**
 * Uma coluna por dia do ciclo, em uma linha só (em card estreito, em semanas): é onde se escolhe o dia a lançar
 * ou, nos que ainda vêm, a folgar.
 * Cheia é um dia normal ou mais, o número marcado é hoje e as tracejadas faltam lançar. Sem trabalho previsto
 * (fim de semana, feriado, folga) sobra só um toco no rodapé, para as semanas aparecerem.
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
          // Nada a fazer nem a mostrar além do toco.
          const rest = !worked && !expected && !isToday;
          const value = worked ? cellNumber.format(day.amount ?? 0) : isToday && expected ? "+" : isOff && !day.holiday ? "–" : "";
          const valueClassName = cn(
            "absolute inset-x-0 text-center text-[11px] leading-none font-bold tracking-[-0.03em] whitespace-nowrap @xl:hidden @[44rem]:block @[44rem]:text-[12px]",
            rest ? "bottom-3" : "bottom-1.5",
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
                "group flex min-w-0 flex-col items-center gap-1 rounded-[8px] disabled:cursor-default",
                !disabled && "cursor-pointer",
                index === 0 && "[grid-column-start:var(--first)] @xl:[grid-column-start:auto]"
              )}
            >
              <span
                className={cn(
                  "relative block h-[56px] w-full overflow-hidden rounded-[8px] @xl:h-[64px]",
                  worked && "bg-track",
                  rest && "after:absolute after:inset-x-0 after:bottom-0 after:h-2 after:rounded-full after:bg-track",
                  expected && !isToday && "border border-dashed border-faint/70",
                  late && "border-bad bg-bad-soft",
                  isToday && !worked && "border-2 border-ink",
                  isSelected && "ring-2 ring-ink ring-offset-1 ring-offset-surface",
                  !disabled && "transition group-hover:brightness-110"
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
                    className="motion-size hatch-recovered absolute inset-x-0"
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
                  "h-[18px] rounded-full px-1 text-[11px] leading-[18px] whitespace-nowrap @xl:text-[12px]",
                  isToday ? "bg-ink font-extrabold text-on-ink" : isSelected ? "font-bold text-ink" : "font-medium text-faint",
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
