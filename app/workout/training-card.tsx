"use client";

import Link from "next/link";
import { Dumbbell } from "lucide-react";

import { Card, CardHeader } from "@/components/ui/card";
import { formatHours } from "@/lib/hours";
import { dayMonthLabel } from "@/lib/month";
import { cn } from "@/lib/utils";
import type { TrainingComparison, TrainingLink, TrainingWeek } from "@/types/overview";

import { monthColumns } from "../_dashboard/chart-parts";
import { LegendItem } from "../_dashboard/month-ruler";
import { useScrub } from "../_dashboard/use-scrub";

interface TrainingCardProps {
  link: TrainingLink;
  className?: string;
}

const daysWord = (count: number) => (count === 1 ? "dia" : "dias");

function Empty({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 items-center justify-center rounded-[20px] border border-dashed border-ink/20 px-4 py-10 text-center">
      <p className="max-w-sm text-[13px] text-muted">{children}</p>
    </div>
  );
}

/** A diferença de horas entre os dois grupos, em palavras: abaixo de uma hora por semana é "praticamente igual". */
function describeDifference({ more, less }: TrainingComparison): string {
  const difference = more.averageMinutes - less.averageMinutes;
  if (Math.abs(difference) < 60) return "Praticamente as mesmas horas: treinar mais não tirou tempo do trabalho.";
  return `${formatHours(Math.abs(difference))} por semana ${difference > 0 ? "a mais" : "a menos"} nas semanas de mais treino.`;
}

/** Uma coluna por semana: a altura são as horas trabalhadas; a cor, se foi uma semana de mais treino. */
function WeekChart({ weeks, threshold }: { weeks: TrainingWeek[]; threshold: number | null }) {
  const count = weeks.length;
  const scrub = useScrub(count);
  const shown = weeks[scrub.index ?? count - 1];
  const top = Math.max(...weeks.map((week) => week.minutes), 1);

  return (
    <div className="mt-5">
      <p className="mb-3 text-[13px] text-muted">
        Semana de {dayMonthLabel(shown.start)}: treinou {shown.trainings} {daysWord(shown.trainings)} e trabalhou{" "}
        <span className="font-semibold text-ink">{formatHours(shown.minutes)}</span>.
      </p>
      <div className="relative">
        <div className="grid h-24 items-end" style={monthColumns(count)} aria-hidden>
          {weeks.map((week, index) => (
            <span key={week.start} className="flex h-full items-end justify-center">
              <span
                className={cn(
                  "w-[76%] max-w-7 rounded-t-[6px] rounded-b-[2px] motion-size",
                  threshold !== null && week.trainings >= threshold ? "bg-lime" : "bg-slice-rest",
                  index === (scrub.index ?? count - 1) && "ring-2 ring-ink/40"
                )}
                style={{ height: `${Math.max(4, (week.minutes / top) * 100)}%` }}
              />
            </span>
          ))}
        </div>
        <div className="mt-1.5 grid text-center text-[11px] text-muted" style={monthColumns(count)} aria-hidden>
          {weeks.map((week) => (
            <span key={week.start}>{week.trainings}</span>
          ))}
        </div>
        <p className="mt-0.5 text-[11px] text-faint">dias de treino em cada semana (altura = horas trabalhadas)</p>
        {/* Uma camada cobre as colunas para o dedo ler a mesma semana nos dois desenhos. */}
        <div className="absolute inset-0 grid touch-pan-y select-none" style={monthColumns(count)} {...scrub.handlers}>
          {weeks.map((week, index) => (
            <button
              key={week.start}
              type="button"
              onFocus={(event) => event.target.matches(":focus-visible") && scrub.setIndex(index)}
              aria-label={`Semana de ${dayMonthLabel(week.start)}: ${week.trainings} ${daysWord(week.trainings)} de treino, ${formatHours(week.minutes)} trabalhadas`}
              className="h-full min-w-0"
            />
          ))}
        </div>
      </div>
    </div>
  );
}

/** Treino e trabalho lado a lado: nas semanas em que se treina mais, trabalha-se mais ou menos? */
export function TrainingCard({ link, className }: TrainingCardProps) {
  const { weeks, comparison, needed, hasWorkout } = link;

  return (
    <Card className={cn("flex flex-col", className)}>
      <CardHeader variant="panel" icon={Dumbbell} title="Treino e trabalho" aside="semanas completas, de segunda a domingo" />

      {!hasWorkout ? (
        <Empty>
          Nenhum treino registrado ainda. Anote as cargas nos exercícios acima, e aqui aparece como as semanas de treino
          se comparam às de trabalho.
        </Empty>
      ) : weeks.length < needed ? (
        <>
          <Empty>
            {weeks.length} de {needed} semanas completas para comparar. Conta a semana (segunda a domingo) com treino
            registrado e ao menos 3 dias de horas lançados no{" "}
            <Link href="/home" className="font-medium text-ink underline">
              Painel
            </Link>
            .
          </Empty>
          {weeks.length > 0 && <WeekChart weeks={weeks} threshold={null} />}
        </>
      ) : !comparison ? (
        <>
          <p className="text-[13px] text-muted">
            Nas últimas {weeks.length} semanas você treinou quase sempre o mesmo número de dias: não há o que comparar
            ainda.
          </p>
          <WeekChart weeks={weeks} threshold={null} />
        </>
      ) : (
        <>
          <div className="rounded-[20px] bg-sunken px-[18px] py-4">
            <p className="text-[13px] text-muted">
              Nas {comparison.more.weeks} semanas em que você treinou {comparison.threshold} ou mais {daysWord(comparison.threshold)},
              trabalhou em média
            </p>
            <p className="display mt-0.5 text-[clamp(32px,3.4vw,44px)] leading-tight text-ink">
              {formatHours(comparison.more.averageMinutes)}
              <span className="ml-2 text-[0.42em] font-medium tracking-normal text-muted">por semana</span>
            </p>
            <p className="mt-1 text-[13px] text-muted">
              Nas outras {comparison.less.weeks}, {formatHours(comparison.less.averageMinutes)}. {describeDifference(comparison)}
            </p>
          </div>
          <WeekChart weeks={weeks} threshold={comparison.threshold} />
          <ul className="mt-4 flex flex-wrap gap-x-8 gap-y-2">
            <LegendItem dot="bg-lime" label={`${comparison.threshold} ou mais dias de treino`} value={`${comparison.more.weeks} semanas`} />
            <LegendItem dot="bg-slice-rest" label="Menos que isso" value={`${comparison.less.weeks} semanas`} />
          </ul>
          <p className="mt-3 text-[12.5px] text-faint">
            É só o que aconteceu nessas semanas: não prova que um causa o outro.
          </p>
        </>
      )}
    </Card>
  );
}
