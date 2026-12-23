import { Bone, DeepBone, SkeletonCard, SkeletonHeading, SkeletonPageHeading, SkeletonRows, SkeletonStatus } from "@/components/ui/skeleton";
import { BOARD_CLASS, getBoardStyle } from "@/lib/board";
import { cn } from "@/lib/utils";

import { WORKOUT_BOARD } from "./board-layout";

const PRESENT = new Set(["head", "now", "sheet", "chart", "week", "measures", "plans", "muscles", "history", "posture", "guide"]);

/** O contorno da página de treino enquanto os dados não chegam. */
export function WorkoutSkeleton() {
  return (
    <SkeletonStatus>
      <div className={BOARD_CLASS} style={getBoardStyle(WORKOUT_BOARD, PRESENT)}>
        <SkeletonPageHeading className="[grid-area:head]" />

        <SkeletonCard className="bg-lime/60 lg:h-[43rem] [grid-area:now]">
          <SkeletonHeading />
          <Bone className="h-14 w-full rounded-[18px]" />
          <Bone className="h-14 w-full rounded-[18px]" />
          <Bone className="h-16 w-full rounded-[20px]" />
        </SkeletonCard>

        <SkeletonCard className="lg:h-[43rem] [grid-area:sheet]">
          <SkeletonHeading />
          <SkeletonRows count={6} />
        </SkeletonCard>

        <SkeletonCard className="[grid-area:chart]">
          <SkeletonHeading />
          <Bone className="min-h-64 w-full flex-1 rounded-[20px]" />
        </SkeletonCard>

        <SkeletonCard className="bg-deep [grid-area:week]">
          <DeepBone className="h-7 w-56 max-w-full" />
          {Array.from({ length: 7 }, (_, index) => (
            <DeepBone key={index} className="h-8" />
          ))}
        </SkeletonCard>

        {/* As classes por extenso: o Tailwind não enxerga um nome montado na hora. */}
        {["[grid-area:measures]", "[grid-area:plans]", "[grid-area:muscles]", "[grid-area:history]"].map((area) => (
          <SkeletonCard key={area} className={area}>
            <SkeletonHeading />
            <SkeletonRows count={6} />
          </SkeletonCard>
        ))}

        {/* Lordose e sistema chegam fechados: só o título. */}
        {["[grid-area:posture]", "[grid-area:guide]"].map((area) => (
          <SkeletonCard key={area} className={cn("self-start", area)}>
            <SkeletonHeading />
          </SkeletonCard>
        ))}
      </div>
    </SkeletonStatus>
  );
}
