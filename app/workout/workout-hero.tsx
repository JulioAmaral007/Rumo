import { Card } from "@/components/ui/card";
import { WEEKDAY_NAMES, dayMonthLabel, weekdayOfDate } from "@/lib/month";
import { cn } from "@/lib/utils";
import { WEEK_PLAN, totalSets, type PlanSession } from "@/lib/workout/plan";

import { HERO_GLOW } from "../_dashboard/hero-glow";

interface WorkoutHeroProps {
  today: string;
  /** O dia da semana (1 a 5) cuja sessão está na tela. */
  selectedWeekday: number;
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
  const left = total - done;
  return (
    <>
      {left === 1 ? "Falta" : "Faltam"} <strong className="font-semibold text-ink">{left}</strong>{" "}
      {left === 1 ? "exercício" : "exercícios"} para fechar o treino de hoje.
    </>
  );
}

function LegendItem({ dot, label, value, note }: { dot: string; label: string; value: number; note: string }) {
  return (
    <li className="flex flex-col gap-1">
      <span className="flex items-center gap-2 text-[13px] text-muted">
        <span className={cn("h-2.5 w-2.5 flex-none rounded-[3px]", dot)} aria-hidden />
        {label}
      </span>
      <span className="text-[18px] font-semibold text-ink">{value}</span>
      <span className="text-[13px] text-muted">{note}</span>
    </li>
  );
}

/** A régua da sessão: um pedaço por exercício, do tamanho das séries; os já registrados hoje ficam em verde-limão. */
function SessionRuler({ session, loggedToday }: { session: PlanSession; loggedToday: readonly boolean[] }) {
  const done = loggedToday.filter(Boolean).length;
  const setsDone = session.exercises.reduce((sum, exercise, index) => sum + (loggedToday[index] ? exercise.sets : 0), 0);
  const sets = totalSets(session);

  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="text-[15px] font-semibold text-ink">A régua da sessão</h2>
        <span className="text-[13px] text-muted">um pedaço por exercício, do tamanho das séries</span>
      </div>
      <div className="flex h-4 gap-[3px]" aria-hidden>
        {session.exercises.map((exercise, index) => (
          <span
            key={exercise.key}
            className={cn(
              "min-w-1.5 basis-0 rounded-[4px] motion-size first:rounded-l-full last:rounded-r-full",
              loggedToday[index] ? "bg-lime" : "bg-raised"
            )}
            style={{ flexGrow: exercise.sets }}
          />
        ))}
      </div>
      <ul className="grid grid-cols-[repeat(auto-fit,minmax(130px,1fr))] gap-x-5 gap-y-4">
        <LegendItem dot="border border-lime-line bg-lime" label="Registrados hoje" value={done} note={`${setsDone} de ${sets} séries`} />
        <LegendItem
          dot="border border-line bg-raised"
          label="Faltam"
          value={session.exercises.length - done}
          note={`${sets - setsDone} séries`}
        />
      </ul>
      <p className="text-[12px] text-faint">Só conta a série na carga de trabalho, com no máximo 3 repetições sobrando.</p>
    </div>
  );
}

/** Quanto da sessão na tela já foi registrado hoje. */
export function WorkoutHero({ today, selectedWeekday, session, loggedToday, className }: WorkoutHeroProps) {
  const done = loggedToday.filter(Boolean).length;
  const total = session.exercises.length;

  return (
    <Card id="resumo" className={cn("relative flex flex-col gap-7 overflow-hidden sm:p-8", className)} style={HERO_GLOW}>
      <div className="flex flex-col gap-3">
        <p className="eyebrow text-[13px] font-semibold text-muted">Registrados hoje</p>
        <p className="display text-[clamp(52px,7vw,76px)] leading-none tracking-[-0.045em] text-ink">
          {done}
          <span className="ml-3 text-[0.34em] font-semibold tracking-normal text-muted">de {total} exercícios</span>
        </p>
        <p className="mt-1 max-w-[34em] text-[16px] leading-relaxed text-muted sm:text-[18px]">
          <Headline today={today} selectedWeekday={selectedWeekday} session={session} done={done} total={total} />
        </p>
      </div>

      <SessionRuler session={session} loggedToday={loggedToday} />
    </Card>
  );
}
