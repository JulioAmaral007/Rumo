import {
  Bone,
  DeepBone,
  SkeletonCard,
  SkeletonHeading,
  SkeletonHero,
  SkeletonPageHeading,
  SkeletonRows,
  SkeletonStats,
  SkeletonStatus,
} from "@/components/ui/skeleton";
import { BOARD_CLASS, getBoardStyle } from "@/lib/board";

import { WORKOUT_BOARD } from "./board-layout";

const PRESENT = new Set([
  "head",
  "hero",
  "week",
  "stats",
  "session",
  "volume",
  "records",
  "loads",
  "measures",
  "training",
  "posture",
  "guide",
]);

/** O contorno de "Cargas" e "Medidas": o quadro de leitura, o gráfico e a lista. */
function SkeletonProgressCard({ className }: { className: string }) {
  return (
    <SkeletonCard className={className}>
      <SkeletonHeading />
      <Bone className="h-24 w-full rounded-[20px]" />
      <Bone className="h-36 w-full rounded-[14px]" />
      <SkeletonRows count={4} />
    </SkeletonCard>
  );
}

/** O contorno da página de treino enquanto os dados não chegam. */
export function WorkoutSkeleton() {
  return (
    <SkeletonStatus>
      <div className={BOARD_CLASS} style={getBoardStyle(WORKOUT_BOARD, PRESENT)}>
        <SkeletonPageHeading className="[grid-area:head]" />
        <SkeletonHero legend={0} className="[grid-area:hero]" />

        <SkeletonCard className="gap-5 border-deep bg-deep xl:p-8 [grid-area:week]">
          <DeepBone className="h-3.5 w-28" />
          <DeepBone className="h-14 w-40 rounded-[12px]" />
          <div className="grid grid-cols-5 gap-1.5">
            {Array.from({ length: 5 }, (_, index) => (
              <DeepBone key={index} className="h-[78px] rounded-[14px]" />
            ))}
          </div>
          <DeepBone className="h-3 w-48" />
        </SkeletonCard>

        <SkeletonStats className="[grid-area:stats]" />

        <SkeletonCard className="[grid-area:session]">
          <SkeletonHeading />
          {Array.from({ length: 5 }, (_, index) => (
            <div key={index} className="flex flex-wrap items-start gap-4 border-t border-line pt-5">
              <Bone className="h-8 w-8 flex-none" />
              <div className="flex min-w-48 flex-1 flex-col gap-2.5">
                <Bone className="h-4 w-48 max-w-full" />
                <Bone className="h-6 w-40" />
                <Bone className="h-3 w-full max-w-sm" />
              </div>
              <Bone className="h-11 w-28 rounded-[12px]" />
              <Bone className="h-11 w-28 rounded-[12px]" />
              <Bone className="h-11 w-28" />
            </div>
          ))}
        </SkeletonCard>

        {/* As classes por extenso: o Tailwind não enxerga um nome montado na hora. */}
        {["[grid-area:volume]", "[grid-area:records]"].map((area) => (
          <SkeletonCard key={area} className={area}>
            <SkeletonHeading />
            <SkeletonRows count={6} />
          </SkeletonCard>
        ))}

        <SkeletonProgressCard className="[grid-area:loads]" />
        <SkeletonProgressCard className="[grid-area:measures]" />

        <SkeletonCard className="[grid-area:training]">
          <SkeletonHeading />
          <Bone className="min-h-52 w-full flex-1 rounded-[18px]" />
        </SkeletonCard>

        {/* Lordose e sistema chegam fechados: só o título. */}
        {["[grid-area:posture]", "[grid-area:guide]"].map((area) => (
          <SkeletonCard key={area} className={`self-start ${area}`}>
            <SkeletonHeading />
          </SkeletonCard>
        ))}
      </div>
    </SkeletonStatus>
  );
}
