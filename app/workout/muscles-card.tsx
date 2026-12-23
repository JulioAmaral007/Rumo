import { memo } from "react";
import { Layers } from "lucide-react";

import { Card } from "@/components/ui/card";
import { CardTitle } from "@/components/ui/card-title";
import { formatDecimal } from "@/lib/decimal";
import { cn } from "@/lib/utils";
import { SETS_RANGE, getWeeklyMuscleSets } from "@/services/workout-volume.service";
import type { MuscleVolume, WorkoutPlan } from "@/types/workout";

/** Os que menos treinam, destacados no desenho e no título. */
const HIGHLIGHTED = 2;

function describeTitle(muscles: readonly MuscleVolume[], lowest: readonly MuscleVolume[]): string {
  if (muscles.every((muscle) => muscle.sets === 0)) return "Monte sua semana";
  if (lowest.length === 0) return `Todos os músculos chegam a ${SETS_RANGE.min} séries`;
  if (lowest.length === 1) return `${lowest[0].label} treina menos`;
  return `${lowest[0].label} e ${lowest[1].label.toLowerCase()} treinam menos`;
}

interface MusclesCardProps {
  plan: WorkoutPlan;
  className?: string;
}

/** As séries de cada músculo na semana, pelas fichas de cada dia. */
export const MusclesCard = memo(function MusclesCard({ plan, className }: MusclesCardProps) {
  const muscles = getWeeklyMuscleSets(plan);
  const scale = Math.max(SETS_RANGE.min, ...muscles.map((muscle) => muscle.sets));
  // Do fim da lista (os que menos treinam), só os abaixo do piso: com todos acima dele não há o que apontar.
  const lowest = muscles.slice(-HIGHLIGHTED).filter((muscle) => muscle.sets < SETS_RANGE.min);

  return (
    <Card className={cn("flex flex-col gap-[22px]", className)}>
      <CardTitle
        icon={Layers}
        title={describeTitle(muscles, lowest)}
        subtitle={`Séries por semana. Músculo que só ajuda conta meia série. A marca é o piso de ${SETS_RANGE.min}.`}
      />
      <ul className="mt-auto flex flex-col gap-2.5">
        {muscles.map((muscle) => (
          <li key={muscle.muscle} className="grid min-h-[30px] grid-cols-[124px_minmax(0,1fr)_40px] items-center gap-3 sm:grid-cols-[150px_minmax(0,1fr)_44px]">
            <span className="text-[14px] font-medium text-ink sm:text-[15px]">{muscle.label}</span>
            <span aria-hidden className="relative h-[18px]">
              <span
                className={cn("motion-size block h-full rounded-[6px]", lowest.includes(muscle) ? "bg-bad" : "bg-parcel")}
                style={{ width: `${(muscle.sets / scale) * 100}%` }}
              />
              <span className="absolute inset-y-[-3px] w-[2px] bg-ink/30" style={{ left: `calc(${(SETS_RANGE.min / scale) * 100}% - 1px)` }} />
            </span>
            <span className="text-right text-[15px] font-bold text-ink">{formatDecimal(muscle.sets, 1)}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
});
