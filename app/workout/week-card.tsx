import { memo } from "react";
import { CalendarDays, Dumbbell } from "lucide-react";

import { Card } from "@/components/ui/card";
import { formatHours } from "@/lib/hours";
import { dayMonthLabel } from "@/lib/month";
import { cn } from "@/lib/utils";
import { getSession } from "@/lib/workout/plan";
import type { TrainingLink, TrainingWeekSummary } from "@/types/overview";
import type { WeekDay } from "@/types/workout";

import { summarizeTraining } from "../_dashboard/training-link-card";

const WEEKDAY_LABELS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];

interface WeekCardProps {
  days: readonly WeekDay[];
  today: string;
  /** O dia que recebe o registro: hoje ou um dia já passado. */
  logDate: string;
  /** Um toque num dia que já passou (ou hoje): o registro passa a entrar nele. */
  onPickDay: (date: string) => void;
  weeks: readonly TrainingWeekSummary[];
  link: TrainingLink | null;
  className?: string;
}

function describeWeek({ start, end, isCurrent }: TrainingWeekSummary): string {
  return isCurrent ? "esta semana" : `${dayMonthLabel(start)} a ${dayMonthLabel(end)}`;
}

/** As horas de trabalho e os treinos das três últimas semanas, lado a lado. */
function TrainingWeeks({ weeks, link }: { weeks: readonly TrainingWeekSummary[]; link: TrainingLink | null }) {
  const longest = Math.max(1, ...weeks.map((week) => week.minutes));

  return (
    <div className="mt-auto flex flex-col gap-3.5 pt-1.5">
      <h3 className="flex items-center gap-2.5 text-[17px] font-bold tracking-[-0.02em]">
        <Dumbbell className="h-[18px] w-[18px] flex-none" strokeWidth={2} aria-hidden />
        Treino e trabalho
      </h3>
      <ul className="flex flex-col gap-3.5">
        {weeks.map((week) => (
          <li key={week.start} className="flex flex-col gap-1.5">
            <p className="flex flex-wrap justify-between gap-x-2.5 text-[14px]">
              <span>{describeWeek(week)}</span>
              <span className="text-on-deep-muted">
                {formatHours(week.minutes)} de trabalho, {week.trainings} {week.trainings === 1 ? "treino" : "treinos"}
              </span>
            </p>
            <div aria-hidden className="grid h-4 grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] gap-2.5">
              <div className="overflow-hidden rounded-[6px] bg-deep-empty">
                <div className="motion-size h-full bg-chart-soft" style={{ width: `${(week.minutes / longest) * 100}%` }} />
              </div>
              <div className="flex gap-1">
                {Array.from({ length: Math.max(week.planned, week.trainings) }, (_, index) => (
                  <span key={index} className={cn("flex-1 rounded-[5px]", index < week.trainings ? "bg-lime" : "bg-deep-line")} />
                ))}
              </div>
            </div>
          </li>
        ))}
      </ul>
      {link?.comparison && (
        <p className="text-[12.5px] text-on-deep-muted">
          {summarizeTraining(link)} É o que aconteceu, não prova que um causa o outro.
        </p>
      )}
    </div>
  );
}

/** A semana: a ficha de cada dia, o que já foi feito e, embaixo, treino e trabalho. */
export const WeekCard = memo(function WeekCard({ days, today, logDate, onPickDay, weeks, link, className }: WeekCardProps) {
  const trained = days.filter((day) => day.trained).length;
  const planned = days.filter((day) => day.session).length;

  return (
    <Card className={cn("flex flex-col gap-[22px] bg-deep text-on-deep", className)}>
      <h2 className="flex items-start gap-2.5 text-[19px] leading-[1.15] font-bold tracking-[-0.03em] sm:text-[22px]">
        <CalendarDays className="mt-[0.1em] h-5 w-5 flex-none" strokeWidth={2} aria-hidden />
        <span className="min-w-0 text-balance">
          {trained} de {planned} treinos nesta semana
        </span>
      </h2>
      <ul className="flex flex-col">
        {days.map(({ date, session, trained: isTrained }, index) => {
          const isToday = date === today;
          const isPicked = date === logDate;
          const canPick = date <= today;
          const status = isPicked && !isToday ? "anotando" : isTrained ? "feito" : isToday && session ? "hoje" : "";
          const content = (
            <>
              <span
                aria-hidden
                className={cn(
                  "h-[22px] w-[22px] flex-none rounded-[7px] border-2",
                  isTrained ? "border-lime bg-lime" : session ? "border-on-deep/40" : "border-transparent"
                )}
              />
              <span className="w-[62px] flex-none">
                {WEEKDAY_LABELS[index]} {Number(date.slice(8))}
              </span>
              <span className="min-w-0 flex-1">{session ? getSession(session).tab : "Descanso"}</span>
              <span className="text-[14px] text-on-deep-muted">{status}</span>
            </>
          );
          const rowClass = cn(
            "flex min-h-[44px] w-full items-center gap-3.5 border-t border-deep-line text-left text-[15px]",
            !session && !isTrained && "opacity-60",
            isToday || isPicked ? "font-bold" : "font-medium"
          );
          return (
            <li key={date}>
              {canPick ? (
                <button
                  type="button"
                  aria-pressed={isPicked}
                  onClick={() => onPickDay(date)}
                  className={cn(rowClass, "cursor-pointer hover:bg-deep-empty", isPicked && !isToday && "bg-deep-empty")}
                >
                  {content}
                </button>
              ) : (
                <div className={rowClass}>{content}</div>
              )}
            </li>
          );
        })}
      </ul>
      <TrainingWeeks weeks={weeks} link={link} />
    </Card>
  );
});
