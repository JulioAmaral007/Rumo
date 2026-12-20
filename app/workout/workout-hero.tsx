import { Card } from "@/components/ui/card";
import { WEEKDAY_NAMES, dayMonthLabel, weekdayOfDate } from "@/lib/month";
import { cn } from "@/lib/utils";
import { WEEK_PLAN, totalSets, type PlanSession } from "@/lib/workout/plan";


interface WorkoutHeroProps {
  today: string;
  /** O dia em que o que se registra é gravado: hoje, ou um dia já passado da semana que se tocou na semana. */
  logDate: string;
  /** O dia da semana (1 a 5) cuja sessão está na tela. */
  selectedWeekday: number;
  session: PlanSession;
  /** Para cada exercício da sessão, se já tem registro em `logDate`. */
  loggedOnDate: readonly boolean[];
  className?: string;
}

function Headline({
  today,
  logDate,
  selectedWeekday,
  session,
  done,
  total,
  next,
}: {
  today: string;
  logDate: string;
  selectedWeekday: number;
  session: PlanSession;
  done: number;
  total: number;
  /** O nome do primeiro exercício da sessão ainda sem registro. */
  next: string | null;
}) {
  const todayWeekday = weekdayOfDate(today);
  const trainsToday = WEEK_PLAN.some((day) => day.weekday === todayWeekday);

  if (logDate !== today) {
    return (
      <>
        Você está vendo a sessão de {WEEKDAY_NAMES[selectedWeekday].toLowerCase()}. O que você registrar entra em{" "}
        {dayMonthLabel(logDate)}.
      </>
    );
  }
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
  // Quantos faltam já está no número grande: a frase diz por onde seguir (pedido do dono, 2026-12-20).
  return next ? (
    <>
      Próximo: <strong className="font-semibold text-ink">{next}</strong>.
    </>
  ) : null;
}

/**
 * A régua da sessão: um pedaço por exercício, do tamanho das séries; os já registrados ficam em verde-limão. O
 * número de exercícios e de séries está no contador acima, então não há legenda.
 */
function SessionRuler({ session, loggedOnDate }: { session: PlanSession; loggedOnDate: readonly boolean[] }) {
  const sets = totalSets(session);
  const setsDone = session.exercises.reduce((sum, exercise, index) => sum + (loggedOnDate[index] ? exercise.sets : 0), 0);

  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="text-[15px] font-semibold text-ink">A régua da sessão</h2>
        <span className="text-[13px] text-muted">
          {setsDone} de {sets} séries · um pedaço por exercício
        </span>
      </div>
      <div className="flex h-4 gap-[3px]" aria-hidden>
        {session.exercises.map((exercise, index) => (
          <span
            key={exercise.key}
            className={cn(
              "min-w-1.5 basis-0 rounded-[4px] motion-size first:rounded-l-full last:rounded-r-full",
              loggedOnDate[index] ? "bg-lime" : "bg-raised"
            )}
            style={{ flexGrow: exercise.sets }}
          />
        ))}
      </div>
      <p className="text-[12px] text-faint">Só conta a série na carga de trabalho, com no máximo 3 repetições sobrando.</p>
    </div>
  );
}

/** Quanto da sessão na tela já foi registrado no dia que está sendo registrado (hoje, por padrão). */
export function WorkoutHero({ today, logDate, selectedWeekday, session, loggedOnDate, className }: WorkoutHeroProps) {
  const done = loggedOnDate.filter(Boolean).length;
  const total = session.exercises.length;
  const next = session.exercises.find((_, index) => !loggedOnDate[index])?.name ?? null;

  return (
    <Card id="resumo" className={cn("relative flex flex-col gap-7 overflow-hidden hero-surface sm:p-8", className)}>
      <div className="flex flex-col gap-3">
        <p className="eyebrow text-[13px] font-semibold text-muted">
          {logDate === today ? "Registrados hoje" : `Registrados em ${dayMonthLabel(logDate)}`}
        </p>
        <p className="display text-[clamp(52px,7vw,76px)] leading-none tracking-[-0.045em] text-ink">
          {done}
          <span className="ml-3 text-[0.34em] font-semibold tracking-normal text-muted">de {total} exercícios</span>
        </p>
        <p className="mt-1 max-w-[34em] text-[16px] leading-relaxed text-muted sm:text-[18px]">
          <Headline
            today={today}
            logDate={logDate}
            selectedWeekday={selectedWeekday}
            session={session}
            done={done}
            total={total}
            next={next}
          />
        </p>
      </div>

      <SessionRuler session={session} loggedOnDate={loggedOnDate} />
    </Card>
  );
}
