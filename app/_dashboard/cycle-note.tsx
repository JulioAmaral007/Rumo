import { dayLabel, dayMonthLabel } from "@/lib/month";
import { cn } from "@/lib/utils";
import type { CycleEarnings } from "@/types/income";

interface CycleNoteProps {
  /** O ciclo de salário do mês na tela: dele vêm as datas e a contagem de dias úteis. */
  earnings: CycleEarnings;
  /** "YYYY-MM-DD" de hoje. */
  today: string;
  className?: string;
}

/** Que dia é hoje (e que dia útil do ciclo, quando ele está na tela) e de quando a quando o ciclo vai. */
export function CycleNote({ earnings: { start, end, days }, today, className }: CycleNoteProps) {
  const workdays = days.filter((day) => day.planned > 0);
  const position = workdays.findIndex((day) => day.date === today);
  const index = position >= 0 ? `, dia útil ${position + 1} de ${workdays.length}` : "";

  return (
    <p className={cn("rounded-[22px] bg-surface px-5 py-3 text-[14px] leading-5 text-balance text-muted shadow-float", className)}>
      {`${dayLabel(today)}${index}. O ciclo vai de ${dayMonthLabel(start)} a ${dayMonthLabel(end)}.`}
    </p>
  );
}
