"use client";

import { Check } from "lucide-react";

import { Card } from "@/components/ui/card";
import { dayMonthLabel, weekdayOfDate, WEEKDAY_NAMES } from "@/lib/month";
import { cn } from "@/lib/utils";
import { WEEK_PLAN, getSession, totalSets, type PlanSession } from "@/lib/workout/plan";

import { HERO_GLOW } from "../_dashboard/hero-glow";
import { LegendItem, legendClass } from "../_dashboard/month-ruler";

interface WorkoutHeroProps {
  today: string;
  /** Segunda a domingo da semana de hoje. */
  weekDates: readonly string[];
  /** Os dias com algum registro de carga. */
  trainedDates: ReadonlySet<string>;
  /** O dia da semana (1 a 5) cuja sessão está na tela. */
  selectedWeekday: number;
  onSelectWeekday: (weekday: number) => void;
  session: PlanSession;
  /** Para cada exercício da sessão, se já tem registro hoje. */
  loggedToday: readonly boolean[];
  className?: string;
}

function Headline({
  today,
  selectedWeekday,
  session,
  done,
  total,
}: {
  today: string;
  selectedWeekday: number;
  session: PlanSession;
  done: number;
  total: number;
}) {
  const todayWeekday = weekdayOfDate(today);
  const trainsToday = WEEK_PLAN.some((day) => day.weekday === todayWeekday);

  if (!trainsToday) {
    return (
      <>
        Hoje é dia de descanso e cardio, de 30 a 40 minutos.{" "}
        {selectedWeekday === 1 ? (
          <>
            A próxima sessão é <strong className="font-semibold text-ink">segunda</strong>: {session.title}.
          </>
        ) : (
          <>Você está vendo a sessão de {WEEKDAY_NAMES[selectedWeekday].toLowerCase()}.</>
        )}
      </>
    );
  }
  if (selectedWeekday !== todayWeekday) {
    return (
      <>
        Você está vendo a sessão de {WEEKDAY_NAMES[selectedWeekday].toLowerCase()}. O que você registrar entra em hoje,{" "}
        {dayMonthLabel(today)}.
      </>
    );
  }
  if (done === 0) return <>Hoje é dia de {session.title}. Comece pelo primeiro exercício.</>;
  if (done === total) return <>Treino completo: os {total} exercícios de hoje estão registrados.</>;
  return (
    <>
      <strong className="font-semibold text-ink">{done}</strong> de {total} exercícios registrados hoje.
    </>
  );
}

/** Os cinco dias de treino da semana: o de hoje marcado, os já treinados com um visto, e um toque troca a sessão na tela. */
function WeekStrip({
  today,
  weekDates,
  trainedDates,
  selectedWeekday,
  onSelectWeekday,
}: Pick<WorkoutHeroProps, "today" | "weekDates" | "trainedDates" | "selectedWeekday" | "onSelectWeekday">) {
  return (
    <div className="mt-6">
      <div role="group" aria-label="Dias de treino da semana" className="grid grid-cols-5 gap-1.5 sm:gap-2.5">
        {WEEK_PLAN.map(({ weekday, label, session }) => {
          const date = weekDates[(weekday + 6) % 7];
          const isSelected = weekday === selectedWeekday;
          const isTrained = trainedDates.has(date);
          const isToday = date === today;
          return (
            <button
              key={weekday}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelectWeekday(weekday)}
              className={cn(
                "flex min-h-[72px] min-w-0 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-[18px] px-1 py-2 transition-[background-color,box-shadow,transform] active:scale-[0.97]",
                isSelected ? "bg-lime-soft ring-1 ring-inset ring-lime-line" : "ring-1 ring-inset ring-line hover:bg-raised"
              )}
            >
              <span className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-faint">
                {label}
                {isToday && <span aria-label="hoje" className="h-1.5 w-1.5 rounded-full bg-ink" />}
              </span>
              <span className="max-w-full truncate text-[12.5px] font-semibold text-ink sm:text-[14px]">
                {getSession(session).tab}
              </span>
              <span className="flex h-4 items-center">
                {isTrained ? (
                  <span className="flex h-4 w-4 items-center justify-center rounded-full bg-lime text-on-lime">
                    <Check className="h-3 w-3" strokeWidth={3} aria-hidden />
                    <span className="sr-only">treinou</span>
                  </span>
                ) : null}
              </span>
            </button>
          );
        })}
      </div>
      <p className="mt-2.5 text-[12px] text-faint">Sábado e domingo: descanso e cardio.</p>
    </div>
  );
}

/** A régua da sessão: um pedaço por exercício, do tamanho das séries; os já registrados hoje ficam em verde-limão. */
function SessionRuler({ session, loggedToday }: { session: PlanSession; loggedToday: readonly boolean[] }) {
  const done = loggedToday.filter(Boolean).length;
  const setsDone = session.exercises.reduce((sum, exercise, index) => sum + (loggedToday[index] ? exercise.sets : 0), 0);
  const sets = totalSets(session);

  return (
    <div className="@container mt-9 sm:mt-12">
      <p className="eyebrow mb-3">A régua da sessão · um pedaço por exercício, do tamanho das séries</p>
      <div className="flex h-14 gap-[3px] overflow-hidden rounded-[14px] sm:h-[72px]" aria-hidden>
        {session.exercises.map((exercise, index) => (
          <span
            key={exercise.key}
            className={cn(
              "@container flex min-w-1.5 basis-0 items-center justify-center rounded-[4px] motion-size",
              loggedToday[index] ? "bg-lime text-on-lime" : "bg-sunken text-faint ring-1 ring-inset ring-line"
            )}
            style={{ flexGrow: exercise.sets }}
          >
            <span className="hidden text-[13px] font-semibold @[2.5rem]:block">{String(index + 1).padStart(2, "0")}</span>
          </span>
        ))}
      </div>
      <ul className={legendClass}>
        <LegendItem
          dot="border border-lime-line bg-lime"
          label="Registrados hoje"
          value={`${done} de ${session.exercises.length}`}
          note={`${setsDone} de ${sets} séries`}
        />
        <LegendItem
          dot="border border-line bg-sunken"
          label="Faltam"
          value={String(session.exercises.length - done)}
          note={`${sets - setsDone} séries`}
        />
      </ul>
    </div>
  );
}

/** A sessão na tela, a semana de treino e quanto dela já foi registrado hoje. */
export function WorkoutHero(props: WorkoutHeroProps) {
  const { today, weekDates, trainedDates, selectedWeekday, onSelectWeekday, session, loggedToday, className } = props;
  const done = loggedToday.filter(Boolean).length;
  const total = session.exercises.length;

  return (
    <Card id="resumo" className={cn("relative overflow-hidden sm:p-8 xl:p-[52px]", className)} style={HERO_GLOW}>
      <div className="flex flex-wrap items-end justify-between gap-x-14 gap-y-7">
        <div className="min-w-0 flex-[1_1_480px]">
          <p className="eyebrow flex flex-wrap gap-x-2.5">
            <span>Treino · 5× por semana</span>
            <span>
              · hoje, {WEEKDAY_NAMES[weekdayOfDate(today)].toLowerCase()} {dayMonthLabel(today)}
            </span>
          </p>

          {/* A `key` faz o nome da sessão subir de novo a cada troca. */}
          <h1
            key={session.id}
            className="display mt-4 animate-rise text-[clamp(38px,11vw,52px)] leading-none tracking-[-0.045em] text-ink sm:text-[clamp(44px,5.8vw,76px)]"
          >
            {session.title}
          </h1>

          <p className="mt-5 max-w-[28em] text-[clamp(18px,2.4vw,27px)] font-medium leading-snug tracking-[-0.02em] text-muted">
            <Headline today={today} selectedWeekday={selectedWeekday} session={session} done={done} total={total} />
          </p>

          <WeekStrip
            today={today}
            weekDates={weekDates}
            trainedDates={trainedDates}
            selectedWeekday={selectedWeekday}
            onSelectWeekday={onSelectWeekday}
          />
        </div>

        <div className="min-w-0 flex-[0_1_auto]">
          <p className="eyebrow">Séries válidas</p>
          <p className="display mt-1 text-[clamp(40px,5.6vw,68px)] leading-none tracking-[-0.045em] text-ink">
            {totalSets(session)}
          </p>
          <p className="mt-2 text-[14px] text-muted">
            em {total} exercícios · {session.days}
          </p>
          <p className="mt-1 max-w-sm text-[12px] text-faint">
            Só conta a série na carga de trabalho, com no máximo 3 repetições sobrando.
          </p>
        </div>
      </div>

      <SessionRuler session={session} loggedToday={loggedToday} />
    </Card>
  );
}
