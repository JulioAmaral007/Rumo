import { Bone, SkeletonCard, SkeletonColumns, SkeletonHeading, SkeletonRows, SkeletonStatus } from "@/components/ui/skeleton";
import { LATE_TABLET_BOARD_CLASS, MAP_BOTTOM_CARD_CLASS, getBoardStyle } from "@/lib/board";
import { cn } from "@/lib/utils";

import { BACKDROP_RISE, DASHBOARD_BOARD, MAP_GRID_CLASS, MAP_SECTION_CLASS, MAP_VIEW_CLASS } from "./board-layout";

const PRESENT = new Set(["bills", "forecast", "reserve", "training"]);

/** O contorno do painel enquanto os dados não chegam. */
export function DashboardSkeleton() {
  return (
    <SkeletonStatus>
      <div className={MAP_SECTION_CLASS}>
        {/* O chão do mapa, de uma borda à outra da janela, até a paisagem chegar. */}
        <div
          className="absolute bottom-0 left-1/2 -z-10 w-screen -translate-x-1/2 bg-route-ground [mask-image:linear-gradient(to_bottom,black_calc(100%-5rem),transparent)]"
          style={{ top: -BACKDROP_RISE }}
        />
        <div className={MAP_GRID_CLASS}>
          <Bone className="h-11 w-72 max-w-full rounded-[14px] xl:col-span-2" />
          <div className={MAP_VIEW_CLASS} />
          <SkeletonCard className="gap-5 xl:col-start-1 xl:row-span-2 xl:row-start-2 xl:h-[36.75rem]">
            <Bone className="h-3.5 w-28" />
            <Bone className="h-10 w-full rounded-[10px]" />
            <Bone className="h-3.5 w-48 max-w-full" />
            <div className="flex gap-3">
              <Bone className="h-12 flex-1 rounded-[14px]" />
              <Bone className="h-12 flex-1 rounded-[14px]" />
            </div>
            <Bone className="h-40 w-full rounded-[20px]" />
          </SkeletonCard>
          <SkeletonCard className={cn("gap-4 xl:col-span-2 xl:col-start-2 xl:row-start-3", MAP_BOTTOM_CARD_CLASS)}>
            <Bone className="h-3.5 w-40" />
            <Bone className="h-12 w-64 max-w-full rounded-[14px]" />
            <Bone className="h-20 w-full rounded-[14px]" />
          </SkeletonCard>
        </div>
      </div>
      <div className={LATE_TABLET_BOARD_CLASS} style={getBoardStyle(DASHBOARD_BOARD, PRESENT)}>
        <SkeletonCard className="[grid-area:bills]">
          <SkeletonHeading />
          <Bone className="h-11 w-full rounded-[16px]" />
          <SkeletonRows count={5} />
        </SkeletonCard>

        <SkeletonCard className="[grid-area:forecast]">
          <SkeletonHeading action />
          <SkeletonColumns count={12} className="h-52" />
          <Bone className="h-5 w-64 max-w-full" />
          <SkeletonColumns count={12} className="h-24" />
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
      </div>
    </SkeletonStatus>
);
}
