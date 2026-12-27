import { Button } from "@/components/ui/button";
import { dayLabel, dayMonthLabel } from "@/lib/month";
import { cn } from "@/lib/utils";
import type { CycleEarnings } from "@/types/income";
import type { MonthKey } from "@/types/month";

import { MonthSwitcher } from "./month-switcher";

interface MonthHeadingProps {
  month: MonthKey;
  onMonthChange: (month: MonthKey) => void;
  /** O ciclo de salário do mês na tela: dele vêm as datas e a contagem de dias úteis. */
  earnings: CycleEarnings;
  /** O mês do ciclo do salário em que hoje cai. */
  currentMonth: MonthKey;
  /** "YYYY-MM-DD" de hoje. */
  today: string;
  className?: string;
}

/** Que dia é hoje (e que dia útil do ciclo, quando ele está na tela) e de quando a quando o ciclo vai. */
function describeCycle({ start, end, days }: CycleEarnings, today: string): string {
  const workdays = days.filter((day) => day.planned > 0);
  const position = workdays.findIndex((day) => day.date === today);
  const index = position >= 0 ? `, dia útil ${position + 1} de ${workdays.length}` : "";
  return `${dayLabel(today)}${index}. O ciclo vai de ${dayMonthLabel(start)} a ${dayMonthLabel(end)}.`;
}

/** O topo do painel: o mês com as setas que o trocam (o único seletor do mês) e o ciclo. É o título da página. */
export function MonthHeading({ month, onMonthChange, earnings, currentMonth, today, className }: MonthHeadingProps) {
  return (
    <div id="mes" className={cn("flex scroll-mt-3 flex-wrap items-center justify-between gap-x-6 gap-y-3.5 pt-1 pb-1", className)}>
      <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto">
        <MonthSwitcher month={month} onMonthChange={onMonthChange} className="w-full sm:w-auto" />
        {month !== currentMonth && (
          <Button variant="soft" onClick={() => onMonthChange(currentMonth)}>
            Mês atual
          </Button>
        )}
      </div>
      <p className="text-[14px] text-muted">{describeCycle(earnings, today)}</p>
    </div>
  );
}
