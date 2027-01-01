"use client";

import { memo, useMemo } from "react";
import { House } from "lucide-react";

import { CATEGORY_META } from "@/app/house/category";
import { buildCity } from "@/lib/house-map/city";
import { HOME_POINT, layoutStreets, type StreetValue } from "@/lib/house-map/streets";
import type { Point } from "@/lib/scenery/geometry";
import { createLabelPlacer } from "@/lib/scenery/label-placement";
import { cn } from "@/lib/utils";

import { LABEL_SIDES, MapLabel, Track, boxAround, measureLabel } from "./map-marks";
import { LABEL_AREA, MapPlane, PlaneSvg, SCENE_BOUNDS } from "./map-stage";
import { formatWhole } from "./landing-ui";

/** A maior rua do mês sempre tem o mesmo comprimento; esta, que não aparece, deixa as outras caberem no quadro. */
const SCALE_REFERENCE: StreetValue = { category: "other", spent: 0, goal: 900 };
const STREET_WIDTH = 13;
const EDGE_WIDTH = 22;
const PIN_SIZE = 48;
const PIN = "absolute flex h-[46px] w-[46px] -translate-1/2 items-center justify-center rounded-full border-4 shadow-[var(--scene-label-shadow)]";
const FILL = "transition-[stroke-dasharray] duration-[800ms]";

const Town = memo(function Town() {
  const layers = useMemo(
    () =>
      buildCity({
        x: SCENE_BOUNDS.minX,
        y: SCENE_BOUNDS.minY,
        width: SCENE_BOUNDS.maxX - SCENE_BOUNDS.minX,
        height: SCENE_BOUNDS.maxY - SCENE_BOUNDS.minY,
      }),
    []
  );
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      {layers.map(({ path, color, stroke, outline }, index) => (
        // A lista nunca muda: a posição é a identidade da camada.
        <path
          key={index}
          d={path}
          style={{ fill: `var(--map-${color})`, stroke: stroke ? `var(--map-${outline ?? color})` : undefined, strokeWidth: stroke }}
        />
      ))}
    </g>
  );
});

/** O bairro da casa: uma rua por gasto do cartão, do tamanho da meta, que enche a cada compra. */
export function HouseMap({ values }: { values: readonly StreetValue[] }) {
  const streets = useMemo(() => layoutStreets([...values, SCALE_REFERENCE], null).slice(0, values.length), [values]);
  const pins = useMemo(() => {
    const place = createLabelPlacer(
      LABEL_AREA,
      [HOME_POINT, ...streets.map((street) => street.end)].map((point) => boxAround(point, PIN_SIZE)),
      streets.flatMap((street) => street.samples)
    );
    return streets.map((street, index) => {
      const { spent, goal } = values[index];
      const { label, icon, dot } = CATEGORY_META[street.category];
      const detail = `${formatWhole(spent)}${goal === null ? "" : ` de ${goal}`}`;
      const [x, y] = street.end;
      const box = place({ x, y, ...measureLabel(label, detail), gap: 31, sides: LABEL_SIDES });
      return { street, label, icon, dot, detail, box, isOver: goal !== null && spent > goal };
    });
  }, [streets, values]);
  // No celular, entre a casa e o mercado: é a rua que a pessoa mais vai encher.
  const focus: Point = [(HOME_POINT[0] + streets[0].end[0]) / 2 + 10, (HOME_POINT[1] + streets[0].end[1]) / 2];

  return (
    <MapPlane focus={focus}>
      <PlaneSvg>
        <Town />
        {streets.map(({ category, path, length, filled }) => (
          <Track key={category} path={path} length={Math.max(length, filled)} width={EDGE_WIDTH} color="var(--map-street-edge)" className={FILL} />
        ))}
        {streets.map(({ category, path, length, filled }) => (
          <g key={category}>
            <Track path={path} length={length} width={STREET_WIDTH} color="var(--map-street-ahead)" />
            <Track path={path} length={Math.min(filled, length)} width={STREET_WIDTH} color="var(--map-street-done)" className={FILL} />
            <Track path={path} from={length} length={filled - length} width={STREET_WIDTH} color="var(--bad)" className={FILL} />
          </g>
        ))}
      </PlaneSvg>
      <span
        aria-hidden
        className={cn(PIN, "border-[var(--scene-compass-ring)] bg-[var(--scene-compass)] text-lime")}
        style={{ left: HOME_POINT[0], top: HOME_POINT[1] }}
      >
        <House className="h-5 w-5" strokeWidth={2.2} />
      </span>
      {pins.map(({ street, label, icon: Icon, dot, detail, box, isOver }) => (
        <div key={street.category}>
          <span
            aria-hidden
            className={cn(PIN, dot, "border-[var(--map-street-edge)] text-on-lime")}
            style={{ left: street.end[0], top: street.end[1] }}
          >
            <Icon className="h-5 w-5" strokeWidth={2.2} />
          </span>
          <MapLabel box={box} title={label} detail={detail} isWarning={isOver} />
        </div>
      ))}
    </MapPlane>
  );
}
