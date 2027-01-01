"use client";

import { useMemo } from "react";

import { useTweenedNumber } from "@/components/ui/use-tweened-number";
import { densify, positionAt, type Rect } from "@/lib/scenery/geometry";
import { createLabelPlacer } from "@/lib/scenery/label-placement";
import { dateInMonth, dayMonthLabel, daysInMonth, parseMonthKey } from "@/lib/month";
import type { SimulatorResult } from "@/services/landing-simulator.service";

import { formatWhole } from "./landing-ui";
import { Compass, Flag, LABEL_SIDES, MapLabel, Track, boxAround, measureLabel } from "./map-marks";
import { MapPlane, PlaneSvg } from "./map-stage";
import { MonthArt } from "./month-art";
import type { MonthLandscape } from "./month-landscapes";

const ROUTE = { edge: 24, width: 15 } as const;
/** À direita da conta, abaixo do seletor do mês e acima da barra de números. */
const LABELS: Rect = { x: 404, y: 24, width: 950, height: 660 };
const MONTH_SWITCHER: Rect = { x: 1050, y: 10, width: 340, height: 92 };

interface MonthMapProps {
  landscape: MonthLandscape;
  result: SimulatorResult;
}

/** O mês como um caminho: o trecho das contas, o que fica com a pessoa e um ponto por dia de trabalho. */
export function MonthMap({ landscape, result }: MonthMapProps) {
  const { month, route, routePath, routeLength, overlay } = landscape;
  const { monthIndex } = parseMonthKey(month);
  const paid = useTweenedNumber(result.billsShare * routeLength);
  const cover = positionAt(route, paid);
  const isCovered = result.coverDate !== null;
  const start = route[0];
  const end = route[route.length - 1];

  const dots = useMemo(
    () => Array.from({ length: result.workDays }, (_, index) => positionAt(route, ((index + 0.5) / result.workDays) * routeLength)),
    [route, routeLength, result.workDays]
  );

  const startTitle = `Saída, ${dayMonthLabel(dateInMonth(month, 1))}`;
  const coverTitle = result.coverDate ? `Contas pagas, ${dayMonthLabel(result.coverDate)}` : "";
  const endTitle = dayMonthLabel(dateInMonth(month, daysInMonth(month)));
  const endDetail = result.surplus < 0 ? `faltam ${formatWhole(-result.surplus)}` : `${formatWhole(result.surplus)} para você`;
  const target = result.billsShare * routeLength;
  const boxes = useMemo(() => {
    const coverAt = positionAt(route, target);
    const place = createLabelPlacer(
      LABELS,
      [
        MONTH_SWITCHER,
        boxAround(start, 50),
        { x: end[0] - 24, y: end[1] - 54, width: 48, height: 56 },
        ...(coverTitle ? [boxAround([coverAt.x, coverAt.y], 32)] : []),
      ],
      densify(route)
    );
    const near = (x: number, y: number, gap: number, title: string, detail?: string) =>
      place({ x, y, ...measureLabel(title, detail), gap, sides: LABEL_SIDES });
    return {
      end: near(end[0], end[1] - 26, 32, endTitle, endDetail),
      start: near(start[0], start[1], 34, startTitle),
      cover: coverTitle ? near(coverAt.x, coverAt.y, 24, coverTitle) : null,
    };
  }, [route, start, end, target, startTitle, coverTitle, endTitle, endDetail]);

  return (
    <MapPlane focus={[cover.x, cover.y]}>
      <div key={month} className="animate-fade">
        <MonthArt monthIndex={monthIndex} />
        <PlaneSvg>
          <Track path={routePath} length={routeLength} width={ROUTE.edge} color="var(--scene-halo)" />
          <Track path={routePath} length={routeLength} width={ROUTE.width} color="var(--scene-ahead)" />
          <Track path={routePath} length={paid} width={ROUTE.width} color="var(--scene-sailed)" />
          {dots.map(({ x, y }, index) => (
            <circle key={index} cx={x} cy={y} r={3.2} style={{ fill: "var(--scene-halo)" }} />
          ))}
          {overlay.map(({ path, fill, stroke, width, opacity }, index) => (
            <path key={index} d={path} style={{ fill, stroke, strokeWidth: width, opacity }} />
          ))}
          {isCovered && <circle cx={cover.x} cy={cover.y} r={12} strokeWidth={5} className="fill-surface stroke-ink" />}
          <Flag at={end} />
          <Compass x={start[0]} y={start[1]} angle={positionAt(route, 1).angle} />
        </PlaneSvg>
        <MapLabel box={boxes.start} title={startTitle} />
        {boxes.cover && <MapLabel box={boxes.cover} title={coverTitle} isActive />}
        <MapLabel box={boxes.end} title={endTitle} detail={endDetail} isWarning={result.surplus < 0} />
      </div>
    </MapPlane>
  );
}
