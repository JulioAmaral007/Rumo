"use client";

import { memo, useMemo } from "react";
import { Layers, TriangleAlert } from "lucide-react";

import { Card, CardHeader } from "@/components/ui/card";
import { formatDecimal } from "@/lib/decimal";
import { cn } from "@/lib/utils";
import { SETS_RANGE, getWeeklyMuscleVolume } from "@/services/workout-volume.service";
import type { Workout } from "@/types/workout";

interface MuscleVolumeCardProps {
  workout: Workout;
  /** Segunda a domingo da semana de hoje. */
  weekDates: readonly string[];
  className?: string;
}

/**
 * As séries de cada músculo na semana, contra a faixa de 10 a 20 que as revisões de hipertrofia mais apontam: a
 * barra clara é o que o plano prevê, o verde-limão é o que já foi registrado nesta semana. Quem fica abaixo de 10
 * ganha um aviso escrito.
 */
function MuscleVolumeCardView({ workout, weekDates, className }: MuscleVolumeCardProps) {
  const volume = useMemo(() => getWeeklyMuscleVolume(workout, weekDates), [workout, weekDates]);
  // A escala acompanha o maior valor, para uma barra nunca passar da trilha.
  const scale = Math.max(SETS_RANGE.max, ...volume.map((item) => item.planned));
  const percent = (sets: number) => `${Math.min(100, (sets / scale) * 100)}%`;

  return (
    <Card id="volume" className={cn("flex flex-col", className)}>
      <CardHeader variant="panel" icon={Layers} title="Séries por músculo" aside="esta semana · meta de 10 a 20" />

      <ul className="flex flex-col gap-3.5">
        {volume.map(({ muscle, label, planned, done }) => {
          const isLow = planned < SETS_RANGE.min;
          return (
            <li key={muscle} className="grid grid-cols-[minmax(0,8.5rem)_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1">
              <span className="text-[14px] font-medium leading-tight text-ink">{label}</span>

              <span className="relative block h-3 rounded-full bg-raised" aria-hidden>
                <span className="motion-size absolute inset-y-0 left-0 rounded-full bg-line" style={{ width: percent(planned) }} />
                <span
                  className="motion-size absolute inset-y-0 left-0 rounded-full bg-lime"
                  style={{ width: percent(done) }}
                />
                {/* O piso da faixa: abaixo dele o músculo recebe pouco. */}
                <span className="absolute -inset-y-1 w-px bg-ink/40" style={{ left: percent(SETS_RANGE.min) }} />
              </span>

              <span className="money text-right text-[13px] text-muted">
                <strong className="font-semibold text-ink">{formatDecimal(done)}</strong> / {formatDecimal(planned)}
              </span>

              {isLow && (
                <span className="col-span-3 flex items-center gap-1.5 text-[12px] text-bad">
                  <TriangleAlert className="h-3.5 w-3.5 flex-none" aria-hidden />
                  Abaixo de {SETS_RANGE.min} séries na semana
                </span>
              )}
            </li>
          );
        })}
      </ul>

      <p className="mt-auto pt-5 text-[12px] text-faint">
        Série direta vale 1 e indireta vale 0,5 (o supino conta meia série de tríceps). “Feito” é o que o plano prevê para
        os exercícios que você registrou, já que o app guarda uma série de trabalho por exercício. A linha marca 10.
      </p>
    </Card>
  );
}

export const MuscleVolumeCard = memo(MuscleVolumeCardView);
