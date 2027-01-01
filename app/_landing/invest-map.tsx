"use client";

import { memo, useMemo } from "react";

import { drawCornerMainland, drawIsland, drawSea, type IslandDrawing } from "@/lib/scenery/archipelago";
import type { PlacedIsland } from "@/lib/scenery/archipelago-layout";
import type { Point } from "@/lib/scenery/geometry";
import { createSheet, drawSailboat, sceneColor, type SceneLayer } from "@/lib/scenery/shapes";
import type { IslandId } from "@/types/investment-map";

import { formatWhole } from "./landing-ui";
import { MapLabel, measureLabel } from "./map-marks";
import { MapPlane, PlaneSvg } from "./map-stage";

/** Pixels quadrados por real: a área de cada ilha é o valor guardado nela. */
const AREA_PER_REAL = 12;
const PLANE = { width: 1384, height: 860 } as const;
/** O mar vai um pouco além do plano, para a janela mais larga ou mais baixa. */
const OVERSCAN = 100;

export interface ExampleHolding {
  id: Extract<IslandId, "reserve" | "treasury" | "fii" | "international" | "crypto">;
  name: string;
  /** Um valor por ativo. */
  values: readonly number[];
}

/** O lugar de cada pedaço de terra e do nome da ilha: os do design, centrados no quadro. */
const PLACES: Record<ExampleHolding["id"], { parts: readonly Point[]; label: Point }> = {
  reserve: { parts: [[448, 270]], label: [390, 345] },
  treasury: { parts: [[755, 580]], label: [705, 640] },
  fii: { parts: [[970, 480], [1058, 540], [962, 586]], label: [1016, 398] },
  international: { parts: [[910, 235]], label: [980, 212] },
  crypto: { parts: [[665, 150]], label: [692, 126] },
};
function placeIsland({ id, values }: ExampleHolding): PlacedIsland<IslandId> {
  const parts = values.map((value, index) => {
    const [x, y] = PLACES[id].parts[index];
    return { id: `${id}-${index}`, x, y, radius: Math.sqrt((value * AREA_PER_REAL) / Math.PI) };
  });
  return { id, x: parts[0].x, y: parts[0].y, radius: Math.max(...parts.map((part) => part.radius)), parts };
}

const Layers = memo(function Layers({ layers }: { layers: readonly SceneLayer[] }) {
  return layers.map(({ path, fill, stroke, strokeWidth, opacity }, index) => (
    // A lista só é refeita inteira: a posição é a identidade da camada.
    <path
      key={index}
      d={path}
      style={{ fill: fill ? sceneColor(fill) : "none", stroke: stroke ? sceneColor(stroke) : undefined, strokeWidth, opacity }}
    />
  ));
});

/** Numa ilha deste tamanho, o Tesouro fica com o bosque da reserva, como no design: o prédio dele sozinho a deixaria vazia. */
function drawExampleIsland(island: PlacedIsland<IslandId>): IslandDrawing {
  if (island.id !== "treasury") return drawIsland(island);
  return { ...drawIsland({ ...island, id: "reserve" }), id: island.id };
}

function drawBoats(): SceneLayer[] {
  const sheet = createSheet();
  drawSailboat(sheet, 470, 500, 13, 0.2);
  drawSailboat(sheet, 1330, 330, 12, -0.4);
  drawSailboat(sheet, 1210, 600, 10, 0.1);
  return sheet.layers;
}

/** O arquipélago da carteira: cada ilha é um tipo de investimento, do tamanho do que há nela. */
export function InvestMap({ holdings }: { holdings: readonly ExampleHolding[] }) {
  const total = holdings.reduce((sum, item) => sum + item.values.reduce((value, part) => value + part, 0), 0);
  const { islands, sea } = useMemo(() => {
    const placed = holdings.map(placeIsland);
    const drawings = placed.map(drawExampleIsland);
    return { islands: drawings, sea: drawSea({ width: PLANE.width, height: PLANE.height, islands: drawings, placed, isCompact: false }) };
  }, [holdings]);
  const mainland = useMemo(() => drawCornerMainland(0, PLANE.height), []);
  const boats = useMemo(() => drawBoats(), []);

  return (
    <MapPlane focus={[570, 300]}>
      <PlaneSvg>
        <rect
          x={-OVERSCAN}
          y={-OVERSCAN}
          width={PLANE.width + OVERSCAN * 2}
          height={PLANE.height + OVERSCAN * 2}
          style={{ fill: sceneColor("sea") }}
        />
        <g className="scene">
          <Layers layers={sea} />
          <Layers layers={mainland.layers} />
        </g>
        {islands.map((island) => (
          <g key={island.id} className="scene">
            <Layers layers={island.layers} />
          </g>
        ))}
        <g className="scene">
          <Layers layers={boats} />
        </g>
      </PlaneSvg>
      {holdings.map(({ id, name, values }) => {
        const value = values.reduce((sum, part) => sum + part, 0);
        const detail = `${formatWhole(value)}, ${Math.round((value / total) * 100)}%`;
        const [x, y] = PLACES[id].label;
        return <MapLabel key={id} box={{ x, y, ...measureLabel(name, detail) }} title={name} detail={detail} />;
      })}
    </MapPlane>
  );
}
