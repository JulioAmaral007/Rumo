import { CalendarDays } from "lucide-react";

import { WEEKDAY_NAMES, dayMonthLabel, weekdayOfDate } from "@/lib/month";
import { cn } from "@/lib/utils";
import type { PlanSession } from "@/lib/workout/plan";

interface WorkoutHeaderProps {
  session: PlanSession;
  /** "YYYY-MM-DD" de hoje. */
  today: string;
  /** Dias com treino registrado na semana de hoje. */
  weekDays: number;
  className?: string;
}

/** O topo da página, como o das outras: a sessão na tela em destaque e, ao lado, onde estamos hoje. */
export function WorkoutHeader({ session, today, weekDays, className }: WorkoutHeaderProps) {
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-x-6 gap-y-4", className)}>
      <div className="flex min-w-0 flex-col gap-1.5">
        <p className="eyebrow text-[12px] font-semibold text-muted sm:text-[13px]">Treino · sessão de {session.days}</p>
        {/* A `key` faz o nome da sessão subir de novo a cada troca. */}
        <h1
          key={session.id}
          className="display animate-rise text-[clamp(34px,4vw,44px)] leading-tight tracking-[-0.035em] text-ink"
        >
          {session.title}
        </h1>
      </div>

      <p className="flex min-h-11 flex-wrap items-center gap-x-2.5 gap-y-1 rounded-full border border-line bg-surface px-4 py-2 text-[13px] text-muted">
        <CalendarDays className="h-3.5 w-3.5 flex-none text-ink" aria-hidden />
        <span>
          Hoje,{" "}
          <strong className="font-semibold text-ink">
            {WEEKDAY_NAMES[weekdayOfDate(today)].toLowerCase()} {dayMonthLabel(today)}
          </strong>
        </span>
        <span aria-hidden className="h-3.5 w-px bg-line" />
        <span>{weekDays} de 5 treinos na semana</span>
      </p>
    </div>
  );
}
