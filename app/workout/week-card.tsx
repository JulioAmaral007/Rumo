import { CalendarCheck, Check } from "lucide-react";

import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { WEEK_PLAN, getSession } from "@/lib/workout/plan";

import { SESSION_ICONS } from "./session-icons";

interface WeekCardProps {
  today: string;
  /** Segunda a domingo da semana de hoje. */
  weekDates: readonly string[];
  /** Os dias com algum registro de carga. */
  trainedDates: ReadonlySet<string>;
  /** O dia da semana (1 a 5) cuja sessão está na tela. */
  selectedWeekday: number;
  /** Um toque num dia: o dia da semana (1 a 5) e a data dele nesta semana. */
  onSelectDay: (weekday: number, date: string) => void;
  className?: string;
}

/**
 * A semana no card escuro de destaque (o lugar da ação de todo dia, como "Lançar hoje" no painel): os cinco dias de
 * treino, o de hoje marcado, os já treinados com um visto, e um toque troca a sessão na tela.
 */
export function WeekCard({ today, weekDates, trainedDates, selectedWeekday, onSelectDay, className }: WeekCardProps) {
  const trained = weekDates.filter((date) => trainedDates.has(date)).length;

  return (
    // A partir de 1024px o card é estreito: folga lateral menor, para "Empurrar" caber no dia.
    <Card className={cn("flex flex-col gap-5 border-deep bg-deep text-on-deep lg:px-4 xl:px-6 xl:py-8", className)}>
      <div className="flex flex-col gap-2.5">
        <h2 className="eyebrow flex items-center gap-2 text-[13px] font-semibold text-lime">
          <CalendarCheck className="h-4 w-4 flex-none" strokeWidth={2} aria-hidden />
          Sua semana
        </h2>
        <p className="display text-[clamp(44px,6vw,64px)] leading-none tracking-[-0.04em]">
          {trained}
          <span className="ml-2 text-[0.3em] font-semibold tracking-normal text-on-deep-muted">de 5 treinos</span>
        </p>
        <p className="text-[14px] text-on-deep-muted">
          Toque num dia para ver a sessão dele. Num dia que já passou, o registro entra nele.
        </p>
      </div>

      <div role="group" aria-label="Dias de treino da semana" className="grid grid-cols-5 gap-1.5 lg:gap-1 xl:gap-1.5 2xl:gap-2">
        {WEEK_PLAN.map(({ weekday, label, session }) => {
          const date = weekDates[(weekday + 6) % 7];
          const isSelected = weekday === selectedWeekday;
          const isTrained = trainedDates.has(date);
          const SessionIcon = SESSION_ICONS[session];
          return (
            <button
              key={weekday}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelectDay(weekday, date)}
              className={cn(
                "flex min-h-[78px] min-w-0 cursor-pointer flex-col items-center justify-center gap-1 rounded-[14px] px-0.5 py-2 transition-[background-color,color,transform] active:scale-[0.97]",
                isSelected ? "bg-lime text-on-lime" : "bg-deep-empty text-on-deep hover:bg-deep-line"
              )}
            >
              <span className="text-[11px] font-semibold uppercase tracking-[0.06em] opacity-80">
                {label}
                {date === today && <span className="sr-only"> (hoje)</span>}
              </span>
              <SessionIcon className="h-5 w-5 flex-none" strokeWidth={2} aria-hidden />
              <span className="max-w-full truncate text-[11px] font-semibold xl:text-[13px]">{getSession(session).tab}</span>
              <span className="flex h-4 items-center">
                {isTrained && (
                  <>
                    <Check className="h-4 w-4" strokeWidth={3} aria-hidden />
                    <span className="sr-only">treinou</span>
                  </>
                )}
              </span>
            </button>
          );
        })}
      </div>

      <p className="mt-auto text-[12px] text-on-deep-muted">Sábado e domingo: descanso e cardio.</p>
    </Card>
  );
}
