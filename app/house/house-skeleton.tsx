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

const PRESENT = new Set(["head", "split", "entry", "boxes", "card", "week", "bills", "buys"]);

/** O contorno da página da casa enquanto os dados não chegam. */
export function HouseSkeleton() {
  return (
    <SkeletonStatus>
      <div className={BOARD_CLASS} style={getBoardStyle(HOUSE_BOARD, PRESENT)}>
        <SkeletonPageHeading className="[grid-area:head]" />
        <SkeletonHero legend={3} className="[grid-area:split]" />
        {/* As classes por extenso: o Tailwind não enxerga um nome montado na hora. */}
        {["[grid-area:entry]", "[grid-area:boxes]", "[grid-area:card]", "[grid-area:week]", "[grid-area:bills]", "[grid-area:buys]"].map(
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
