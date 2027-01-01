import { Bone, DeepBone, SkeletonCard, SkeletonHeading, SkeletonRows, SkeletonStatus } from "@/components/ui/skeleton";
import { BOARD_CLASS, MAP_BOTTOM_CARD_CLASS, getBoardStyle } from "@/lib/board";
import { cn } from "@/lib/utils";

import { WORKOUT_BOARD } from "./board-layout";

const PRESENT = new Set(["map", "sheet", "week", "chart", "muscles", "measures", "plans", "history", "posture", "guide"]);

/** O contorno da página de treino enquanto os dados não chegam. */
export function WorkoutSkeleton() {
  return (
    <SkeletonStatus>
      <div className={BOARD_CLASS} style={getBoardStyle(WORKOUT_BOARD, PRESENT)}>
        <div className="relative pb-5 sm:pb-8 xl:pb-10 [grid-area:map]">
          {/* O gramado do mapa, no mesmo lugar em que ele vai aparecer (ver `ParkMap`). */}
          <div className="absolute -top-72 -bottom-10 left-1/2 -z-10 w-screen -translate-x-1/2 bg-park-ground [mask-image:linear-gradient(to_bottom,black_calc(100%-6rem),transparent)]" />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Bone className="h-11 w-72 max-w-full rounded-[14px] bg-surface/60" />
            <Bone className="h-[52px] w-full bg-surface sm:w-[28rem]" />
          </div>
          <div className="grid gap-3 pt-[21.75rem] sm:grid-cols-2 sm:gap-5 sm:pt-[30.25rem] xl:mt-3 xl:h-[calc(clamp(34.5rem,calc(100svh-19.625rem),41.875rem)+8.5rem)] xl:grid-cols-[23.25rem_minmax(0,1fr)] xl:pt-0">
            <SkeletonCard className="bg-lime/60 xl:h-[36.75rem] xl:self-start">
              <Bone className="h-4 w-40" />
              <Bone className="h-8 w-56 max-w-full" />
              <Bone className="h-14 w-full rounded-[18px]" />
              <Bone className="h-14 w-full rounded-[18px]" />
              <Bone className="h-16 w-full rounded-[20px]" />
            </SkeletonCard>
            <SkeletonCard className={cn("self-start xl:self-end", MAP_BOTTOM_CARD_CLASS)}>
              <Bone className="h-11 w-48" />
              <Bone className="h-6 w-full" />
            </SkeletonCard>
          </div>
        </div>

        <SkeletonCard className="lg:h-[43rem] [grid-area:sheet]">
          <SkeletonHeading />
          <SkeletonRows count={6} />
        </SkeletonCard>

        <SkeletonCard className="bg-deep lg:h-[43rem] [grid-area:week]">
          <DeepBone className="h-7 w-56 max-w-full" />
          {Array.from({ length: 7 }, (_, index) => (
            <DeepBone key={index} className="h-8" />
          ))}
        </SkeletonCard>

        <SkeletonCard className="[grid-area:chart]">
          <SkeletonHeading />
          <Bone className="min-h-64 w-full flex-1 rounded-[20px]" />
        </SkeletonCard>

        {/* As classes por extenso: o Tailwind não enxerga um nome montado na hora. */}
        {["[grid-area:muscles]", "[grid-area:measures]", "[grid-area:plans]", "[grid-area:history]"].map((area) => (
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
