import { memo } from "react";
import { TrendingUp } from "lucide-react";

import { Card } from "@/components/ui/card";
import { CardTitle } from "@/components/ui/card-title";
import { formatDecimal } from "@/lib/decimal";
import { cn } from "@/lib/utils";
import { getRepsToRaise } from "@/services/workout-strength.service";
import * as workoutService from "@/services/workout.service";
import type { LoadPoint, SheetExercise } from "@/types/workout";

import { LoadColumns } from "./load-columns";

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
        subtitle="Cada coluna é um treino e enche com as repetições. Cheia, é hora de subir a carga."
      />

      {points.length > 0 ? (
        <LoadColumns exercise={exercise} points={points} pendingKg={pendingKg} today={today} />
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
