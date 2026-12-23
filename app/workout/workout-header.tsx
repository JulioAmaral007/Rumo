import { TriangleAlert } from "lucide-react";

import { dayLabel } from "@/lib/month";
import { cn } from "@/lib/utils";
import type { MonthKey } from "@/types/month";

import { MonthSwitcher } from "../_dashboard/month-switcher";

interface WorkoutHeaderProps {
  month: MonthKey;
  currentMonth: MonthKey;
  onMonthChange: (month: MonthKey) => void;
  /** O dia já passado que recebe o que se anota; `null` é hoje. */
  pickedDate: string | null;
  onBackToToday: () => void;
  className?: string;
}

const LINK = "min-h-11 cursor-pointer text-[14px] font-semibold text-ink underline underline-offset-[3px]";

/** O mês da página (os últimos treinos e a evolução seguem) e, ao anotar um dia que passou, o aviso de qual é. */
export function WorkoutHeader({
  month,
  currentMonth,
  onMonthChange,
  pickedDate,
  onBackToToday,
  className,
}: WorkoutHeaderProps) {
  return (
    <div className={cn("flex flex-wrap items-center justify-between gap-x-6 gap-y-3", className)}>
      <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
        <MonthSwitcher month={month} onMonthChange={onMonthChange} />
        {month !== currentMonth && (
          <button type="button" onClick={() => onMonthChange(currentMonth)} className={LINK}>
            Mês atual
          </button>
        )}
      </div>
      {pickedDate && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <p className="flex items-center gap-2 rounded-[12px] bg-bad-soft px-3.5 py-2 text-[14px] font-medium text-bad">
            <TriangleAlert className="h-4 w-4 flex-none" aria-hidden />
            Anotando em {dayLabel(pickedDate)}
          </p>
          <button type="button" onClick={onBackToToday} className={LINK}>
            Voltar para hoje
          </button>
        </div>
      )}
    </div>
  );
}
