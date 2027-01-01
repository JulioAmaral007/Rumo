import { useTweenedNumber } from "@/components/ui/use-tweened-number";
import { positionAt } from "@/lib/scenery/geometry";
import { parseMonthKey } from "@/lib/month";

import { Compass, Track } from "./map-marks";
import { MonthArt, type Crop } from "./month-art";
import type { MonthLandscape } from "./month-landscapes";

const CROP: Crop = { x: 410, y: 150, width: 900, height: 440 };

interface DailyMapProps {
  landscape: MonthLandscape;
  logged: number;
  workDays: number;
}

/** Um pedaço do mapa do mês de exemplo: a seta anda a cada dia lançado. */
export function DailyMap({ landscape, logged, workDays }: DailyMapProps) {
  const { month, route, routePath, routeLength, ground } = landscape;
  const walked = useTweenedNumber((logged / workDays) * routeLength);

  return (
    <span aria-hidden className="relative block aspect-[900/440] w-full overflow-hidden rounded-[16px]" style={{ background: ground }}>
      <MonthArt monthIndex={parseMonthKey(month).monthIndex} crop={CROP} />
      <svg viewBox={`${CROP.x} ${CROP.y} ${CROP.width} ${CROP.height}`} className="absolute inset-0 h-full w-full">
        <Track path={routePath} length={routeLength} width={38} color="var(--scene-halo)" />
        <Track path={routePath} length={routeLength} width={23} color="var(--scene-ahead)" />
        <Track path={routePath} length={walked} width={23} color="var(--scene-sailed)" />
        <Compass {...positionAt(route, walked)} scale={1.7} />
      </svg>
    </span>
  );
}
