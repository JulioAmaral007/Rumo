import {
  Bone,
  DeepBone,
  SkeletonCard,
  SkeletonHeading,
  SkeletonHero,
  SkeletonPageHeading,
  SkeletonRows,
  SkeletonStatus,
} from "@/components/ui/skeleton";
import { BOARD_CLASS, getBoardStyle } from "@/lib/board";

import { INVESTMENTS_BOARD } from "./board-layout";

const PRESENT = new Set(["head", "hero", "next", "limits", "work", "growth", "assets", "freedom"]);

/** O contorno da página de investimentos enquanto os dados não chegam. */
export function InvestmentsSkeleton() {
  return (
    <SkeletonStatus>
      <div className={BOARD_CLASS} style={getBoardStyle(INVESTMENTS_BOARD, PRESENT)}>
        <SkeletonPageHeading className="[grid-area:head]" />
        <SkeletonHero className="lg:h-[43rem] [grid-area:hero]" />

        <SkeletonCard className="lg:h-[43rem] [grid-area:next]">
          <SkeletonHeading />
          <Bone className="h-14 w-52 rounded-[12px]" />
          <SkeletonRows count={4} />
          <Bone className="h-[60px] w-full rounded-[20px]" />
        </SkeletonCard>

        <SkeletonCard className="[grid-area:limits]">
          <SkeletonHeading />
          <SkeletonRows count={5} />
        </SkeletonCard>

        <SkeletonCard className="gap-5 bg-deep [grid-area:work]">
          <DeepBone className="h-7 w-3/4" />
          <DeepBone className="h-4 w-full" />
          <DeepBone className="h-12 w-full rounded-[6px]" />
          <DeepBone className="h-4 w-full" />
          <DeepBone className="h-4 w-full" />
          <DeepBone className="h-4 w-full" />
        </SkeletonCard>

        <SkeletonCard className="gap-6 [grid-area:growth]">
          <SkeletonHeading action />
          <Bone className="h-11 w-full rounded-[12px]" />
          <Bone className="h-[250px] w-full rounded-[16px]" />
        </SkeletonCard>

        <SkeletonCard className="[grid-area:assets]">
          <SkeletonHeading />
          <SkeletonRows count={8} />
        </SkeletonCard>

        <SkeletonCard className="[grid-area:freedom]">
          <SkeletonHeading />
          <div className="grid gap-7 lg:grid-cols-2 lg:gap-10">
            <Bone className="h-56 w-full rounded-[16px]" />
            <SkeletonRows count={6} />
          </div>
        </SkeletonCard>
      </div>
    </SkeletonStatus>
  );
}
