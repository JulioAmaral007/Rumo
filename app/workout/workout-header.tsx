import { TriangleAlert } from "lucide-react";

import { dayLabel } from "@/lib/month";
import type { MonthKey } from "@/types/month";

import { MonthSwitcher } from "../_dashboard/month-switcher";

interface WorkoutHeadingProps {
  month: MonthKey;
  currentMonth: MonthKey;
  onMonthChange: (month: MonthKey) => void;
}

const LINK = "min-h-11 cursor-pointer text-[14px] font-semibold text-ink underline underline-offset-[3px]";

/** O mês da página: os últimos treinos e a evolução seguem. Fica sobre o mapa. */
export function WorkoutHeading({ month, currentMonth, onMonthChange }: WorkoutHeadingProps) {
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
      <MonthSwitcher month={month} onMonthChange={onMonthChange} />
      {month !== currentMonth && (
        <button type="button" onClick={() => onMonthChange(currentMonth)} className={LINK}>
          Mês atual
        </button>
      )}
    </div>
  );
}

interface PastDayNoticeProps {
  /** O dia já passado que recebe o que se anota. */
  date: string;
  onBackToToday: () => void;
}

/** Ao anotar um dia que passou, o aviso de qual é. */
export function PastDayNotice({ date, onBackToToday }: PastDayNoticeProps) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 rounded-[18px] bg-surface py-1 pr-4 pl-1.5 shadow-float">
      <p className="flex items-center gap-2 rounded-[14px] bg-bad-soft px-3 py-2 text-[14px] font-medium text-bad">
        <TriangleAlert className="h-4 w-4 flex-none" aria-hidden />
        Anotando em {dayLabel(date)}
      </p>
      <button type="button" onClick={onBackToToday} className={LINK}>
        Voltar para hoje
      </button>
    </div>
  );
}
