import { CalendarDays } from "lucide-react";

import { Button } from "@/components/ui/button";
import { WEEKDAY_NAMES, dayMonthLabel, getDueDate, weekdayOfDate } from "@/lib/month";
import { cn } from "@/lib/utils";
import type { CycleEarnings } from "@/types/income";
import type { MonthKey } from "@/types/month";

import { MonthSwitcher } from "./month-switcher";

interface MonthHeadingProps {
  month: MonthKey;
  onMonthChange: (month: MonthKey) => void;
  /** O ciclo de salário do mês na tela: dele vêm as datas e a contagem de dias úteis. */
  earnings: CycleEarnings;
  /** O mês do calendário em que estamos. */
  currentMonth: MonthKey;
  /** "YYYY-MM-DD" de hoje. */
  today: string;
  className?: string;
}

/** Quando vencem as contas do mês. */
function describeDue(month: MonthKey, today: string): string {
  const due = getDueDate(month);
  if (due === today) return "contas vencem hoje";
  return `contas ${due < today ? "venceram" : "vencem"} em ${dayMonthLabel(due)}`;
}

/** Segunda a sexta: os dias que contam como dia útil no ciclo. */
function isWeekday(date: string): boolean {
  const weekday = weekdayOfDate(date);
  return weekday >= 1 && weekday <= 5;
}

/**
 * O topo do painel: o ciclo e o vencimento, o mês com as setas que o trocam (o único seletor do mês) e, ao lado,
 * onde estamos hoje. É o título da página: o `id="mes"` é o primeiro atalho da barra do celular.
 */
export function MonthHeading({ month, onMonthChange, earnings, currentMonth, today, className }: MonthHeadingProps) {
  const { start, end, days } = earnings;
  const workdays = days.filter((day) => isWeekday(day.date));
  const isTodayInCycle = start <= today && today <= end;
  const elapsed = workdays.filter((day) => day.date <= today).length;

  return (
    <div id="mes" className={cn("flex scroll-mt-3 flex-wrap items-end justify-between gap-x-6 gap-y-4", className)}>
      <div className="flex w-full min-w-0 flex-col gap-1.5 sm:w-auto">
        <p className="eyebrow text-[12px] font-semibold text-muted sm:text-[13px]">
          Ciclo {dayMonthLabel(start)} → {dayMonthLabel(end)} · {describeDue(month, today)}
        </p>
        <MonthSwitcher month={month} onMonthChange={onMonthChange} compact />
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        {month !== currentMonth && <Button onClick={() => onMonthChange(currentMonth)}>Mês atual</Button>}
        <p className="flex min-h-11 items-center gap-2.5 rounded-full border border-line bg-surface px-4 text-[13px] text-muted">
          <CalendarDays className="h-3.5 w-3.5 flex-none text-ink" aria-hidden />
          <span>
            Hoje,{" "}
            <strong className="font-semibold text-ink">
              {WEEKDAY_NAMES[weekdayOfDate(today)].toLowerCase()} {dayMonthLabel(today)}
            </strong>
          </span>
          {isTodayInCycle && workdays.length > 0 && (
            <>
              <span aria-hidden className="h-3.5 w-px bg-line" />
              <span>
                {elapsed} de {workdays.length} dias úteis
              </span>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
