import {
  Bone,
  DeepBone,
  SkeletonCard,
  SkeletonColumns,
  SkeletonHeading,
  SkeletonHero,
  SkeletonPageHeading,
  SkeletonRows,
  SkeletonStats,
  SkeletonStatus,
} from "@/components/ui/skeleton";
import { BOARD_CLASS, getBoardStyle } from "@/lib/board";

import { INVESTMENTS_BOARD } from "./board-layout";

const PRESENT = new Set(["head", "hero", "work", "stats", "assets", "div", "limits", "freedom", "evolution", "suggestions", "ceiling"]);

/** O contorno de um dos três cards de baixo com barras. */
function SkeletonChartCard({ className }: { className: string }) {
  return (
    <SkeletonCard className={className}>
      <SkeletonHeading />
      <Bone className="h-12 w-44 rounded-[12px]" />
      <SkeletonColumns count={8} className="h-28" />
      <SkeletonRows count={2} />
    </SkeletonCard>
  );
}

/** O contorno da página de investimentos enquanto os dados não chegam. */
export function InvestmentsSkeleton() {
  return (
    <SkeletonStatus>
      <div className={BOARD_CLASS} style={getBoardStyle(INVESTMENTS_BOARD, PRESENT)}>
        <SkeletonPageHeading className="[grid-area:head]" />
        <SkeletonHero className="[grid-area:hero]" />

        <SkeletonCard className="gap-5 border-deep bg-deep sm:p-8 [grid-area:work]">
          <DeepBone className="h-3.5 w-44" />
          <DeepBone className="h-14 w-36 rounded-[12px]" />
          <DeepBone className="h-4 w-full" />
          <DeepBone className="h-10 w-full rounded-[6px]" />
          <DeepBone className="h-4 w-full" />
          <DeepBone className="h-4 w-full" />
        </SkeletonCard>

        <SkeletonStats count={2} className="[grid-area:stats]" />

        <SkeletonCard className="[grid-area:assets]">
          <SkeletonHeading />
          <SkeletonRows count={8} />
          <Bone className="h-[72px] w-full rounded-[14px]" />
        </SkeletonCard>

        <SkeletonCard className="[grid-area:div]">
          <SkeletonHeading action />
          <Bone className="h-12 w-40 rounded-[12px]" />
          <SkeletonRows count={4} />
          <SkeletonColumns count={12} className="h-20" />
        </SkeletonCard>

        <SkeletonCard className="[grid-area:limits]">
          <SkeletonHeading action />
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="flex flex-col gap-2">
              <Bone className="h-3.5 w-32" />
              <Bone className="h-2 w-full" />
            </div>
          ))}
        </SkeletonCard>

        <SkeletonChartCard className="[grid-area:evolution]" />

        <SkeletonCard className="[grid-area:freedom]">
          <SkeletonHeading />
          <div className="grid gap-7 lg:grid-cols-2 lg:gap-10">
            <div className="flex flex-col gap-4">
              <Bone className="h-12 w-52 rounded-[12px]" />
              <Bone className="h-11 w-full rounded-full" />
            </div>
            <div className="flex flex-col gap-4">
              <Bone className="h-3 w-full" />
              <Bone className="h-16 w-full rounded-[16px]" />
            </div>
          </div>
        </SkeletonCard>

        <SkeletonCard className="[grid-area:suggestions]">
          <SkeletonHeading />
          <Bone className="h-11 w-72 max-w-full rounded-full" />
          <SkeletonRows count={5} />
        </SkeletonCard>

        <SkeletonCard className="[grid-area:ceiling]">
          <SkeletonHeading />
          <div className="grid gap-7 lg:grid-cols-2 lg:gap-10">
            <div className="flex flex-col gap-4">
              {Array.from({ length: 4 }, (_, index) => (
                <Bone key={index} className="h-12 w-full rounded-[14px]" />
              ))}
            </div>
            <div className="flex flex-col gap-4">
              <Bone className="h-12 w-44 rounded-[12px]" />
              <SkeletonRows count={3} />
            </div>
          </div>
        </SkeletonCard>
      </div>
    </SkeletonStatus>
  );
}
