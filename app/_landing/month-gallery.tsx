import { MONTH_NAMES, parseMonthKey } from "@/lib/month";
import { cn } from "@/lib/utils";
import type { MonthKey } from "@/types/month";

import { SectionHead, formatWhole } from "./landing-ui";
import { Track } from "./map-marks";
import { MonthArt, type Crop } from "./month-art";
import type { MonthLandscape } from "./month-landscapes";

const CROP: Crop = { x: 410, y: 90, width: 900, height: 560 };

export interface GalleryMonth {
  landscape: MonthLandscape;
  surplus: number;
  workDays: number;
}

interface MonthGalleryProps {
  months: readonly GalleryMonth[];
  selected: MonthKey;
  /** A diferença entre o mês mais longo e o mais curto, no ritmo de quem mexeu na conta. */
  spread: number;
  onSelect: (month: MonthKey) => void;
}

/** Os 12 meses lado a lado: cada um com o seu lugar e a sua sobra. Tocar num deles o leva para o mapa grande. */
export function MonthGallery({ months, selected, spread, onSelect }: MonthGalleryProps) {
  return (
    <>
      <SectionHead
        id="meses"
        title="Cada mês tem o seu mapa."
        lead={`E o seu valor. Com a mesma hora e o mesmo trabalho, a diferença entre o mês mais longo e o mais curto é de ${formatWhole(spread)}.`}
      />
      <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-x-4 md:grid-cols-4 xl:grid-cols-6">
        {months.map(({ landscape, surplus, workDays }) => {
          const { month, routePath, routeLength, ground } = landscape;
          const { monthIndex } = parseMonthKey(month);
          const isSelected = month === selected;
          return (
            <button
              key={month}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelect(month)}
              className="group flex min-w-0 cursor-pointer flex-col gap-2.5 rounded-[20px] text-left"
            >
              <span
                className={cn(
                  "relative block aspect-[900/560] w-full overflow-hidden rounded-[20px] ring-ink transition-shadow",
                  isSelected ? "ring-4" : "group-hover:ring-2"
                )}
                style={{ background: ground }}
              >
                <MonthArt monthIndex={monthIndex} crop={CROP} />
                <svg aria-hidden viewBox={`${CROP.x} ${CROP.y} ${CROP.width} ${CROP.height}`} className="absolute inset-0 h-full w-full">
                  <Track path={routePath} length={routeLength} width={40} color="var(--scene-halo)" />
                  <Track path={routePath} length={routeLength} width={25} color="var(--scene-ahead)" />
                </svg>
              </span>
              <span className="flex flex-wrap items-baseline justify-between gap-x-2 px-1">
                <strong className="text-[15px] font-bold tracking-[-0.02em]">{MONTH_NAMES[monthIndex]}</strong>
                <strong className={cn("money text-[15px] font-bold", surplus < 0 && "text-bad")}>
                  {surplus < 0 && "▼ "}
                  {formatWhole(surplus)}
                </strong>
                <span className="w-full text-[13px] text-muted">{workDays} dias úteis</span>
              </span>
            </button>
          );
        })}
      </div>
    </>
  );
}
