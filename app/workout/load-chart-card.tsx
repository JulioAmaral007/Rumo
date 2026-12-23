import { memo } from "react";
import { TrendingUp } from "lucide-react";

import { Card } from "@/components/ui/card";
import { CardTitle } from "@/components/ui/card-title";
import { formatDecimal } from "@/lib/decimal";
import { dayMonthLabel } from "@/lib/month";
import { cn } from "@/lib/utils";
import { getRepsToRaise } from "@/services/workout-strength.service";
import * as workoutService from "@/services/workout.service";
import type { LoadPoint, SheetExercise } from "@/types/workout";

/** Quantos treinos o gráfico mostra: cabem com as datas embaixo até na tela do celular. */
export const CHART_SESSIONS = 8;

interface LoadChartCardProps {
  exercise: SheetExercise;
  /** Os últimos treinos do exercício até o fim do mês na tela, do mais antigo ao mais novo. */
  points: readonly LoadPoint[];
  /** A carga de hoje ainda por fazer; `null` quando já há série, quando não há sugestão ou em outro mês. */
  pendingKg: number | null;
  today: string;
  className?: string;
}

const sumReps = (point: LoadPoint) => point.reps.reduce((sum, value) => sum + value, 0);

interface Dot {
  key: string;
  value: number;
  date: string;
  detail: string;
  label: string | null;
  isPending: boolean;
}

/** A carga de cada treino em degraus; sem carga nenhuma (peso do corpo), as repetições. */
function StepChart({ points, pendingKg, today }: Pick<LoadChartCardProps, "points" | "pendingKg" | "today">) {
  const usesReps = points.every((point) => point.kg === 0);
  const values = points.map((point) => (usesReps ? sumReps(point) : point.kg));
  const format = (value: number) => (usesReps ? `${value} rep.` : workoutService.describeKg(value));

  const pending = usesReps ? null : pendingKg;
  const top = Math.max(...values, pending ?? 0);
  const bottom = Math.min(...values);
  const span = Math.max(top - bottom, usesReps ? 1 : 2.5);
  const count = points.length + (pending === null ? 0 : 1);
  const x = (index: number) => (count < 2 ? 50 : 6 + (index / (count - 1)) * 88);
  const y = (value: number) => (top === bottom ? 52 : 80 - ((value - bottom) / span) * 56);

  const line = values
    .map((value, index) => {
      if (index === 0) return `M${x(0) * 10},${y(value)}`;
      return `L${x(index) * 10},${y(values[index - 1])} L${x(index) * 10},${y(value)}`;
    })
    .join(" ");
  const area = `${line} L${x(values.length - 1) * 10},100 L${x(0) * 10},100 Z`;

  const dots: Dot[] = points.map((point, index) => ({
    key: point.date,
    value: values[index],
    date: point.date === today ? "hoje" : dayMonthLabel(point.date),
    detail: usesReps ? format(values[index]) : `${sumReps(point)} rep.`,
    // O número aparece quando a carga muda, e no último ponto.
    label:
      index === 0 || values[index] !== values[index - 1] || (index === points.length - 1 && pending === null)
        ? format(values[index])
        : null,
    isPending: false,
  }));
  if (pending !== null) {
    // Com a mesma carga do último treino o número já está escrito ao lado.
    const label = pending === values.at(-1) ? null : format(pending);
    dots.push({ key: "pending", value: pending, date: "hoje", detail: "a fazer", label, isPending: true });
  }

  return (
    <figure
      className="flex min-h-[260px] flex-1 flex-col sm:min-h-[300px]"
      aria-label={`Carga de cada treino: ${points.map((point, index) => `${dayMonthLabel(point.date)}, ${format(values[index])}`).join("; ")}`}
    >
      <div className="relative flex-1">
        <svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden className="absolute inset-0 h-full w-full">
          <path d={area} className="fill-chart-soft opacity-55" />
          <path d={line} fill="none" strokeWidth="3" strokeLinejoin="round" vectorEffect="non-scaling-stroke" className="stroke-good" />
        </svg>
        {dots.map((dot, index) => (
          <span key={dot.key} aria-hidden>
            <span
              className={cn(
                "absolute -mt-[7px] -ml-[7px] h-3.5 w-3.5 rounded-full border-[3px] border-good ring-4 ring-surface",
                dot.isPending ? "bg-surface" : "bg-good"
              )}
              style={{ left: `${x(index)}%`, top: `${y(dot.value)}%` }}
            />
            {dot.label && (
              <span
                className="absolute -translate-x-1/2 -translate-y-[34px] text-[13px] font-bold whitespace-nowrap text-ink sm:text-[14px]"
                style={{ left: `${x(index)}%`, top: `${y(dot.value)}%` }}
              >
                {dot.label}
              </span>
            )}
          </span>
        ))}
      </div>
      <div aria-hidden className="relative h-12 border-t border-line">
        {dots.map((dot, index) => (
          <span
            key={dot.key}
            className={cn(
              "absolute top-2 -translate-x-1/2 text-center text-[12px] leading-[1.35] whitespace-nowrap text-ink sm:text-[13px]",
              dot.isPending && "font-bold",
              // Num card estreito, uma data sim, outra não (contando do fim, para a última ficar).
              (dots.length - 1 - index) % 2 === 1 && dots.length > 5 && "@max-lg:hidden"
            )}
            style={{ left: `${x(index)}%` }}
          >
            {dot.date}
            <span className="block text-muted @max-lg:hidden">{dot.detail}</span>
          </span>
        ))}
      </div>
    </figure>
  );
}

function Figure({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <dt className="text-[13px] text-muted">{label}</dt>
      <dd className="text-[17px] font-bold tracking-[-0.02em] text-ink sm:text-[19px]">{value}</dd>
      <dd className="text-[13px] text-muted">{detail}</dd>
    </div>
  );
}

function describeTitle(name: string, points: readonly LoadPoint[]): string {
  const first = points[0];
  const last = points.at(-1);
  if (!first || !last) return `${name} ainda não tem registro`;
  if (last.kg === 0) return `${name}: ${sumReps(last)} repetições`;
  const load = workoutService.describeKg(last.kg);
  return first.kg === last.kg ? `${name} continua com ${load}` : `${name} foi de ${workoutService.describeKg(first.kg)} para ${load}`;
}

/** A evolução do exercício escolhido na ficha: a carga de cada treino e o que falta para subir. */
export const LoadChartCard = memo(function LoadChartCard({ exercise, points, pendingKg, today, className }: LoadChartCardProps) {
  const last = points.at(-1);
  const missing = last && last.reps.length > 0 ? getRepsToRaise(last.reps, exercise) : null;
  const lifted = last ? last.kg * sumReps(last) : 0;

  return (
    <Card className={cn("@container flex flex-col gap-6", className)}>
      <CardTitle
        icon={TrendingUp}
        title={describeTitle(exercise.name, points)}
        subtitle="Carga de cada treino. Escolha outro exercício na ficha para trocar."
      />

      {points.length > 0 ? (
        <StepChart points={points} pendingKg={pendingKg} today={today} />
      ) : (
        <p className="grid min-h-[260px] flex-1 place-items-center rounded-[20px] bg-sunken p-6 text-center text-[15px] text-muted">
          Anote a primeira série no bloco verde e o gráfico começa aqui.
        </p>
      )}

      <dl className="grid gap-4 border-t border-line pt-5 @md:grid-cols-3">
        <Figure
          label="Última vez"
          value={last ? workoutService.describeKg(last.kg) : "nenhuma"}
          detail={last ? `${last.reps.join(", ")} repetições` : "anote a primeira série"}
        />
        <Figure label="Carga levantada" value={`${Math.round(lifted).toLocaleString("pt-BR")} kg`} detail="soma das séries" />
        <Figure
          label="Para subir"
          value={missing === null ? "sem dados" : missing === 0 ? "já pode" : `${missing} ${missing === 1 ? "repetição" : "repetições"}`}
          detail={
            missing === 0
              ? `mais ${formatDecimal(exercise.step, 2)} kg`
              : `até ${exercise.sets} × ${workoutService.topOfRange(exercise.reps)}`
          }
        />
      </dl>
    </Card>
  );
});
