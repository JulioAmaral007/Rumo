import { Bone, SkeletonCard, SkeletonHeading, SkeletonRows, SkeletonStatus } from "@/components/ui/skeleton";
import { BOARD_CLASS, MAP_BOTTOM_CARD_CLASS, getBoardStyle } from "@/lib/board";
import { cn } from "@/lib/utils";

import { HOUSE_BOARD } from "./board-layout";
import { MAP_ENTRY_CLASS, MAP_FREE_CLASS, MAP_GRID_CLASS, MAP_LAYER_CLASS, MAP_PEOPLE_CLASS, MAP_SHARE_CLASS } from "./map-layout";

const PRESENT = new Set(["cats", "week", "buys", "bills", "boxes"]);

/** O contorno da página da casa enquanto os dados não chegam: o chão do mapa, ainda sem a cidade, e os cards. */
export function HouseSkeleton() {
  return (
    <SkeletonStatus>
      <div className="relative mb-10 xl:mb-16">
        <div className={MAP_LAYER_CLASS} />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Bone className="h-14 w-80 max-w-full bg-surface" />
          <Bone className="h-14 w-[30rem] max-w-full bg-surface" />
        </div>
        <div className={MAP_GRID_CLASS}>
          <div className={MAP_FREE_CLASS} />
          <SkeletonCard className={`lg:h-[38rem] xl:h-[36.75rem] ${MAP_ENTRY_CLASS}`}>
            <SkeletonHeading />
            <SkeletonRows count={6} />
          </SkeletonCard>
          <SkeletonCard className={`h-[4.5rem] lg:w-96 ${MAP_PEOPLE_CLASS}`}>{null}</SkeletonCard>
          <SkeletonCard className={cn(MAP_SHARE_CLASS, MAP_BOTTOM_CARD_CLASS)}>
            <Bone className="h-3.5 w-40" />
            <Bone className="h-11 w-56 max-w-full rounded-[14px]" />
          </SkeletonCard>
        </div>
      </div>
      <div className={BOARD_CLASS} style={getBoardStyle(HOUSE_BOARD, PRESENT)}>
        {/* As classes por extenso: o Tailwind não enxerga um nome montado na hora. */}
        {["[grid-area:cats]", "[grid-area:week]", "[grid-area:buys]", "[grid-area:bills]", "[grid-area:boxes]"].map((area) => (
          <SkeletonCard key={area} className={area}>
            <SkeletonHeading />
            <SkeletonRows count={5} />
          </SkeletonCard>
        ))}
      </div>
    </SkeletonStatus>
  );
}
