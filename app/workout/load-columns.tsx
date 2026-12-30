import { ArrowUp } from "lucide-react";

import { formatDecimal } from "@/lib/decimal";
import { dayMonthLabel } from "@/lib/month";
import { cn } from "@/lib/utils";
import { getGoalShare } from "@/services/workout-strength.service";
import * as workoutService from "@/services/workout.service";
import type { LoadPoint, SheetExercise } from "@/types/workout";

interface LoadColumnsProps {
  exercise: SheetExercise;
  points: readonly LoadPoint[];
  /** A carga de hoje ainda por fazer; `null` quando não há o que sugerir. */
  pendingKg: number | null;
  today: string;
}

/** A altura da coluna, em % do desenho: a menor carga do período e a maior. O que sobra em cima é do número da carga. */
const LEVEL = { min: 54, max: 88 } as const;

interface Column {
  kg: number;
  date: string;
  /** Repetições somadas; `null` num registro só com a carga. */
  reps: number | null;
  /** Quanto falta para subir a carga, de 0 a 1 (cheia). */
  share: number;
  isPending: boolean;
}

const sumReps = (reps: readonly number[]) => reps.reduce((sum, value) => sum + value, 0);

/**
 * Uma coluna por treino, na linguagem da faixa de dias do painel: a altura é a carga (só a ordem, em degraus) e o
 * preenchimento é o quanto as repetições chegaram perto de liberar a próxima. Cheia, a coluna seguinte sobe.
 */
export function LoadColumns({ exercise, points, pendingKg, today }: LoadColumnsProps) {
  const usesReps = points.every((point) => point.kg === 0);
  const columns: Column[] = points.map((point) => ({
    kg: point.kg,
    date: point.date === today ? "hoje" : dayMonthLabel(point.date),
    reps: point.reps.length > 0 ? sumReps(point.reps) : null,
    share: getGoalShare(point.reps, exercise, point.date === today),
    isPending: false,
  }));
  if (pendingKg !== null && !usesReps) {
    columns.push({ kg: pendingKg, date: "hoje", reps: null, share: 0, isPending: true });
  }

  const loads = columns.map((column) => column.kg);
  const lowest = Math.min(...loads);
  const span = Math.max(...loads) - lowest;
  const levelOf = (kg: number) =>
    span === 0 ? LEVEL.max : LEVEL.min + ((kg - lowest) / span) * (LEVEL.max - LEVEL.min);

  const summary = points
    .map((point) => `${dayMonthLabel(point.date)}, ${workoutService.describeKg(point.kg)}, ${sumReps(point.reps)} repetições`)
    .join("; ");

  return (
    <figure className="flex min-h-[260px] flex-1 flex-col gap-2.5 sm:min-h-[300px]" aria-label={`Carga de cada treino: ${summary}`}>
      {/* A chave é a posição: ao trocar de exercício, as mesmas colunas crescem ou encolhem até os novos valores. */}
      <div aria-hidden className="relative flex-1">
        <div className="absolute inset-0 flex gap-1 @md:gap-2 @2xl:gap-3">
          {columns.map((column, index) => {
            const isNewLoad = index === 0 || column.kg !== columns[index - 1].kg;
            const isFull = column.share >= 1;
            return (
              <div key={index} className="flex h-full max-w-28 min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
                {isNewLoad && !usesReps && (
                  <span className="text-[14px] leading-none font-bold tracking-[-0.02em] whitespace-nowrap text-ink @lg:text-[17px]">
                    {column.kg > 0 ? formatDecimal(column.kg, 2) : "corpo"}
                    {column.kg > 0 && <span className="ml-0.5 text-[12px] font-semibold text-muted @max-lg:hidden">kg</span>}
                  </span>
                )}
                <div
                  className={cn(
                    "motion-size relative w-full flex-none overflow-hidden rounded-[10px] @md:rounded-[14px] @2xl:rounded-[18px]",
                    column.isPending ? "border-2 border-dashed border-faint" : "bg-track"
                  )}
                  style={{ height: `${levelOf(column.kg)}%` }}
                >
                  <span
                    className={cn("motion-size absolute inset-x-0 bottom-0", isFull ? "bg-lime" : "bg-parcel")}
                    style={{ height: `${column.share * 100}%` }}
                  />
                  {isFull && (
                    <ArrowUp className="absolute top-2.5 left-1/2 h-4 w-4 -translate-x-1/2 text-on-lime @2xl:top-3 @2xl:h-5 @2xl:w-5" strokeWidth={2.5} />
                  )}
                  {column.reps !== null && (
                    <span className="absolute inset-x-0 bottom-2.5 text-center text-[14px] leading-none font-bold text-on-lime @lg:text-[17px] @2xl:bottom-3.5">
                      {column.reps}
                      <span className="mt-1 block text-[12px] font-semibold @max-lg:hidden">rep.</span>
                    </span>
                  )}
                  {column.isPending && (
                    <span className="absolute inset-x-0 bottom-3.5 text-center text-[12px] font-semibold text-muted @max-lg:hidden">a fazer</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <div aria-hidden className="flex gap-1 @md:gap-2 @2xl:gap-3">
        {columns.map((column, index) => (
          <span
            key={index}
            className={cn(
              "flex max-w-28 min-w-0 flex-1 justify-center text-[11px] whitespace-nowrap @lg:text-[13px]",
              column.date === "hoje" ? "font-bold text-ink" : "text-muted"
            )}
          >
            {column.date}
          </span>
        ))}
      </div>
    </figure>
  );
}
