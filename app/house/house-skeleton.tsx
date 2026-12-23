import {
  SkeletonCard,
  SkeletonHeading,
  SkeletonHero,
  SkeletonPageHeading,
  SkeletonRows,
  SkeletonStatus,
} from "@/components/ui/skeleton";
import { BOARD_CLASS, getBoardStyle } from "@/lib/board";

import { HOUSE_BOARD } from "./board-layout";

const PRESENT = new Set(["head", "split", "entry", "cats", "week", "buys", "bills", "boxes"]);

/** O contorno da página da casa enquanto os dados não chegam. */
export function HouseSkeleton() {
  return (
    <SkeletonStatus>
      <div className={BOARD_CLASS} style={getBoardStyle(HOUSE_BOARD, PRESENT)}>
        <SkeletonPageHeading className="[grid-area:head]" />
        <SkeletonHero legend={3} className="lg:h-[43rem] [grid-area:split]" />
        {/* As classes por extenso: o Tailwind não enxerga um nome montado na hora. */}
        {["lg:h-[43rem] [grid-area:entry]", "[grid-area:cats]", "[grid-area:week]", "[grid-area:buys]", "[grid-area:bills]", "[grid-area:boxes]"].map(
          (area) => (
            <SkeletonCard key={area} className={area}>
              <SkeletonHeading />
              <SkeletonRows count={5} />
            </SkeletonCard>
          )
        )}
      </div>
    </SkeletonStatus>
  );
}
