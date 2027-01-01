"use client";

import { memo, useMemo } from "react";
import { Check } from "lucide-react";

import { useTweenedNumber } from "@/components/ui/use-tweened-number";
import { positionAt } from "@/lib/scenery/geometry";
import { createLabelPlacer } from "@/lib/scenery/label-placement";
import { cn } from "@/lib/utils";
import type { ParkLayer } from "@/lib/workout/park/drawing";
import { densify, toLine } from "@/lib/workout/park/geometry";
import { drawTrees } from "@/lib/workout/park/scenery";
import { getPark, type Park } from "@/lib/workout/park/scenes";
import type { SessionId } from "@/lib/workout/plan";

import { Compass, Flag, LABEL_SIDES, MapLabel, Track, boxAround, measureLabel } from "./map-marks";
import { LABEL_AREA, MapPlane, PlaneSvg, SCENE_BOUNDS } from "./map-stage";

const EDGE_WIDTH = 24;
const TRACK_WIDTH = 14;
const STOP_SIZE = 38;
const BOUNDS = { left: SCENE_BOUNDS.minX, top: SCENE_BOUNDS.minY, right: SCENE_BOUNDS.maxX, bottom: SCENE_BOUNDS.maxY };

const paint = (tone: string | undefined) => (tone ? `var(--park-${tone})` : "none");

function Layers({ layers }: { layers: readonly ParkLayer[] }) {
  return layers.map(({ d, fill, stroke, width, opacity }, index) => (
    // A lista nunca muda: a posição é a identidade da camada.
    <path key={index} d={d} style={{ fill: paint(fill), stroke: paint(stroke), strokeWidth: width, opacity }} />
  ));
}

const Scenery = memo(function Scenery({ park }: { park: Park }) {
  const trees = useMemo(() => drawTrees(park, BOUNDS, []), [park]);
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <Layers layers={park.ground} />
      <Layers layers={trees} />
      <Layers layers={park.top} />
    </g>
  );
});

interface WorkoutMapProps {
  session: SessionId;
  exercises: readonly string[];
  setsPerExercise: number;
  /** Séries anotadas da ficha. */
  done: number;
}

/** O parque da ficha: cada série anotada anda um passo no percurso, e cada exercício é uma parada. */
export function WorkoutMap({ session, exercises, setsPerExercise, done }: WorkoutMapProps) {
  const park = getPark(session);
  const total = exercises.length * setsPerExercise;
  const step = park.length / total;
  const walked = useTweenedNumber(done * step);
  const runner = positionAt(park.route, Math.min(walked, park.length - 1));
  const path = useMemo(() => toLine(park.route), [park]);
  const end = park.route[park.route.length - 1];

  const stops = useMemo(() => {
    const placed = exercises.map((name, index) => ({ name, ...positionAt(park.route, (index + 0.5) * setsPerExercise * step) }));
    const place = createLabelPlacer(
      // O alto fica para o seletor da ficha.
      { ...LABEL_AREA, y: 100, height: 540 },
      [{ x: end[0] - 24, y: end[1] - 54, width: 48, height: 56 }, ...placed.map(({ x, y }) => boxAround([x, y], STOP_SIZE))],
      densify(park.route)
    );
    return placed.map((stop) => ({ ...stop, box: place({ x: stop.x, y: stop.y, ...measureLabel(stop.name), gap: 27, sides: LABEL_SIDES }) }));
  }, [exercises, park, setsPerExercise, step, end]);
  const dots = useMemo(() => Array.from({ length: total - 1 }, (_, index) => positionAt(park.route, (index + 1) * step)), [park, step, total]);
  const target = positionAt(park.route, Math.min(done * step, park.length - 1));

  return (
    <MapPlane focus={[target.x + 20, target.y]}>
      <div key={session} className="animate-fade">
        <PlaneSvg>
          <Scenery park={park} />
          <Track path={path} length={park.length} width={EDGE_WIDTH} color="var(--park-route-edge)" />
          <Track path={path} length={park.length} width={TRACK_WIDTH} color="var(--park-route)" />
          <Track path={path} length={Math.min(walked, park.length)} width={TRACK_WIDTH} color="var(--park-route-done)" />
          {dots.map(({ x, y }, index) => (
            <circle key={index} cx={x} cy={y} r={3.4} style={{ fill: "var(--park-route-edge)" }} />
          ))}
          <Flag at={end} />
        </PlaneSvg>
        {stops.map(({ name, x, y, box }, index) => {
          const isDone = done >= (index + 1) * setsPerExercise;
          const isCurrent = !isDone && done >= index * setsPerExercise;
          return (
            <div key={name}>
              <span
                className={cn(
                  "absolute flex h-[38px] w-[38px] -translate-1/2 items-center justify-center rounded-full border-[3px] text-[15px] font-bold transition-colors",
                  isDone
                    ? "border-park-route-edge bg-park-route-done text-park-on-route-done"
                    : "border-ink bg-surface text-ink"
                )}
                style={{ left: x, top: y }}
              >
                {isDone ? <Check className="h-[17px] w-[17px]" strokeWidth={3.4} aria-hidden /> : index + 1}
              </span>
              <MapLabel box={box} title={name} isActive={isCurrent} />
            </div>
          );
        })}
        <PlaneSvg className="z-20">
          <Compass {...runner} scale={0.86} />
        </PlaneSvg>
      </div>
    </MapPlane>
  );
}
