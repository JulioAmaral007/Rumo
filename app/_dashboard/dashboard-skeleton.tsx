import {
  Bone,
  DeepBone,
  SkeletonCard,
  SkeletonColumns,
  SkeletonHeading,
  SkeletonHero,
  SkeletonPageHeading,
  SkeletonRows,
  SkeletonStatus,
} from "@/components/ui/skeleton";
import { LATE_TABLET_BOARD_CLASS, getBoardStyle } from "@/lib/board";

import { DASHBOARD_BOARD } from "./board-layout";

/** O que a maioria dos meses tem: o fechamento só existe num mês já encerrado. */
const PRESENT = new Set([
  "hero",
  "today",
  "salary",
  "calendar",
  "expenses",
  "weight",
  "surplus",
  "installments",
  "reserve",
  "forecast",
  "training",
]);

/** O contorno do painel enquanto os dados não chegam. */
export function DashboardSkeleton() {
  return (
    <SkeletonStatus>
      <div className="flex flex-col gap-4 sm:gap-5 2xl:gap-6">
        <SkeletonPageHeading />
        <div className={LATE_TABLET_BOARD_CLASS} style={getBoardStyle(DASHBOARD_BOARD, PRESENT)}>
          <SkeletonHero className="[grid-area:hero]" />

          <SkeletonCard className="gap-5 border-deep bg-deep sm:p-8 [grid-area:today]">
            <DeepBone className="h-3.5 w-28" />
            <DeepBone className="h-8 w-44 rounded-[10px]" />
            <DeepBone className="h-[52px] w-full rounded-[14px]" />
            <div className="flex gap-3">
              <DeepBone className="h-11 flex-1 rounded-[12px]" />
              <DeepBone className="h-11 flex-1 rounded-[12px]" />
            </div>
            <DeepBone className="h-11 w-full rounded-[12px]" />
          </SkeletonCard>

          <SkeletonCard className="[grid-area:salary]">
            <SkeletonHeading />
            <div className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
              <div className="flex flex-col gap-4">
                <Bone className="h-10 w-48 rounded-[12px]" />
                <div className="grid grid-cols-2 gap-3">
                  {Array.from({ length: 4 }, (_, index) => (
                    <Bone key={index} className="h-20 rounded-[16px]" />
                  ))}
                </div>
              </div>
              <Bone className="h-72 w-full rounded-[16px] lg:h-full" />
            </div>
          </SkeletonCard>

          <SkeletonCard className="[grid-area:calendar]">
            <SkeletonHeading />
            <div className="grid grid-cols-7 gap-1.5">
              {Array.from({ length: 35 }, (_, index) => (
                <Bone key={index} className="h-[52px] rounded-[12px] sm:h-[58px]" />
              ))}
            </div>
          </SkeletonCard>

          <SkeletonCard className="[grid-area:expenses]">
            <SkeletonHeading />
            <Bone className="h-[74px] w-full rounded-[14px]" />
            <SkeletonRows count={6} />
          </SkeletonCard>

          <SkeletonCard className="[grid-area:weight]">
            <SkeletonHeading />
            <Bone className="h-14 w-full rounded-[14px]" />
            <SkeletonRows count={5} />
          </SkeletonCard>

          <SkeletonCard className="[grid-area:surplus]">
            <SkeletonHeading />
            <Bone className="h-44 w-full rounded-[20px]" />
            <Bone className="h-9 w-full rounded-[12px]" />
            <SkeletonRows count={5} />
          </SkeletonCard>

          <SkeletonCard className="[grid-area:installments]">
            <SkeletonHeading />
            <Bone className="h-16 w-full rounded-[14px]" />
            <SkeletonRows count={3} />
          </SkeletonCard>

          <SkeletonCard className="[grid-area:reserve]">
            <SkeletonHeading />
            <Bone className="h-28 w-full rounded-[16px]" />
            <Bone className="h-9 w-full rounded-[12px]" />
            <Bone className="h-12 w-full rounded-[12px]" />
          </SkeletonCard>

          <SkeletonCard className="[grid-area:forecast]">
            <SkeletonHeading action />
            <div className="flex flex-wrap items-end gap-6">
              <Bone className="h-14 w-52 rounded-[12px]" />
              <Bone className="h-14 min-w-56 flex-1 rounded-[14px]" />
            </div>
            <SkeletonColumns count={12} className="h-52" />
          </SkeletonCard>

          <SkeletonCard className="[grid-area:training]">
            <SkeletonHeading />
            <Bone className="min-h-52 w-full flex-1 rounded-[18px]" />
          </SkeletonCard>
        </div>
      </div>
    </SkeletonStatus>
  );
}
