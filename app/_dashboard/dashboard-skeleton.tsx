import { Bone, SkeletonCard, SkeletonColumns, SkeletonHeading, SkeletonRows, SkeletonStatus } from "@/components/ui/skeleton";
import { LATE_TABLET_BOARD_CLASS, getBoardStyle } from "@/lib/board";

import { DASHBOARD_BOARD } from "./board-layout";

const PRESENT = new Set(["hero", "today", "bills", "forecast", "reserve", "training", "year"]);

/** O contorno do painel enquanto os dados não chegam. */
export function DashboardSkeleton() {
  return (
    <SkeletonStatus>
      <div className="flex flex-col gap-4 sm:gap-5">
        <div className="flex flex-wrap items-center justify-between gap-4 py-1">
          <Bone className="h-11 w-72 max-w-full rounded-[14px]" />
          <Bone className="h-3.5 w-64 max-w-full" />
        </div>
        <div className={LATE_TABLET_BOARD_CLASS} style={getBoardStyle(DASHBOARD_BOARD, PRESENT)}>
          <SkeletonCard className="gap-7 lg:h-[43rem] [grid-area:hero]">
            <Bone className="h-3.5 w-40" />
            <Bone className="h-20 w-72 max-w-full rounded-[14px]" />
            <Bone className="h-56 w-full rounded-[16px]" />
            <SkeletonColumns count={30} className="h-14" />
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
              {Array.from({ length: 5 }, (_, index) => (
                <Bone key={index} className="h-14 rounded-[12px] first:col-span-2 lg:first:col-span-1" />
              ))}
            </div>
          </SkeletonCard>

          <SkeletonCard className="gap-5 lg:h-[43rem] [grid-area:today]">
            <Bone className="h-3.5 w-28" />
            <Bone className="h-9 w-full rounded-[10px]" />
            <Bone className="h-[68px] w-full rounded-[20px]" />
            <div className="flex gap-3">
              <Bone className="h-12 flex-1 rounded-[14px]" />
              <Bone className="h-12 flex-1 rounded-[14px]" />
            </div>
          </SkeletonCard>

          <SkeletonCard className="[grid-area:bills]">
            <SkeletonHeading />
            <Bone className="h-11 w-full rounded-[16px]" />
            <SkeletonRows count={5} />
          </SkeletonCard>

          <SkeletonCard className="[grid-area:forecast]">
            <SkeletonHeading action />
            <SkeletonColumns count={12} className="h-52" />
          </SkeletonCard>

          <SkeletonCard className="[grid-area:reserve]">
            <SkeletonHeading />
            <div className="grid grid-cols-6 gap-1.5">
              {Array.from({ length: 12 }, (_, index) => (
                <Bone key={index} className="h-11 rounded-[10px]" />
              ))}
            </div>
            <Bone className="h-24 w-full rounded-[20px]" />
          </SkeletonCard>

          <SkeletonCard className="[grid-area:training]">
            <Bone className="h-4 w-40" />
            <Bone className="h-3.5 w-56 max-w-full" />
          </SkeletonCard>

          <SkeletonCard className="[grid-area:year]">
            <SkeletonHeading />
            <SkeletonColumns count={12} className="h-36" />
          </SkeletonCard>
        </div>
      </div>
    </SkeletonStatus>
  );
}
