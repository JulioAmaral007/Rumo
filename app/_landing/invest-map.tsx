"use client";

import { memo, useMemo } from "react";

import { useTweenedNumber } from "@/components/ui/use-tweened-number";
import { drawCornerMainland, drawIsland, drawSea, type IslandDrawing } from "@/lib/scenery/archipelago";
import type { PlacedIsland } from "@/lib/scenery/archipelago-layout";
import { densify, inflate, isInside, linePath, measureLine, positionAt, smoothCurve, type Point } from "@/lib/scenery/geometry";
import { createSheet, drawSailboat, sceneColor, type SceneLayer } from "@/lib/scenery/shapes";
import { cn } from "@/lib/utils";
import type { IslandId } from "@/types/investment-map";

import { formatWhole } from "./landing-ui";
import { Compass, MapLabel, Track, measureLabel } from "./map-marks";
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

/** O lugar de cada pedaço de terra e do nome da ilha, os do design. */
const PLACES: Record<ExampleHolding["id"], { parts: readonly Point[]; label: Point }> = {
  reserve: { parts: [[668, 270]], label: [610, 345] },
  treasury: { parts: [[975, 580]], label: [925, 640] },
  fii: { parts: [[1190, 480], [1278, 540], [1182, 586]], label: [1236, 398] },
  international: { parts: [[1130, 235]], label: [1200, 212] },
  crypto: { parts: [[885, 150]], label: [912, 126] },
};
/** Depois do aporte a ilha cresce: o nome desce para não a cobrir. */
const GROWN_LABEL: Point = [1064, 344];

const SEA_ROUTE = densify(smoothCurve([[446, 600], [560, 590], [700, 540], [830, 470], [900, 380], [985, 300], [1110, 250]]), 6);
/** A folga entre o fim da rota e a praia. */
const LANDING_GAP = 34;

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

/** A rota acaba na praia da ilha de destino, que anda quando a ilha cresce. */
function getRoute(destination: IslandDrawing): Point[] {
  const [{ x, y, points }] = destination.outlines;
  const shore = inflate(points, x, y, LANDING_GAP);
  const end = SEA_ROUTE.findIndex(([px, py]) => isInside(shore, px, py));
  return end > 1 ? SEA_ROUTE.slice(0, end) : SEA_ROUTE;
}

function drawBoats(): SceneLayer[] {
  const sheet = createSheet();
  drawSailboat(sheet, 500, 470, 13, 0.2);
  drawSailboat(sheet, 1330, 330, 12, -0.4);
  drawSailboat(sheet, 790, 660, 10, 0.1);
  return sheet.layers;
}

interface InvestMapProps {
  holdings: readonly ExampleHolding[];
  /** O aporte na ilha dos internacionais. */
  contribution: number;
  isSent: boolean;
}

/** O arquipélago da carteira: cada ilha é um tipo de investimento, e o barco leva o aporte até a que está pequena. */
export function InvestMap({ holdings, contribution, isSent }: InvestMapProps) {
  const total = holdings.reduce((sum, item) => sum + item.values.reduce((value, part) => value + part, 0), 0);
  const scenes = useMemo(() => {
    const draw = (extra: number) => {
      const placed = holdings.map((item) =>
        placeIsland(item.id === "international" ? { ...item, values: item.values.map((value) => value + extra) } : item)
      );
      const islands = placed.map(drawExampleIsland);
      const destination = islands.find((island) => island.id === "international") ?? islands[0];
      const route = getRoute(destination);
      const sea = drawSea({ width: PLANE.width, height: PLANE.height, islands, placed, isCompact: false });
      return { islands, sea, route, length: measureLine(route) };
    };
    return { before: draw(0), after: draw(contribution) };
  }, [holdings, contribution]);
  const mainland = useMemo(() => drawCornerMainland(0, PLANE.height), []);
  const boats = useMemo(() => drawBoats(), []);

  const target = isSent ? scenes.after.length : 0;
  const sailed = useTweenedNumber(target);
  const hasArrived = isSent && Math.abs(sailed - target) < 1;
  const { route } = isSent ? scenes.after : scenes.before;
  const { islands, sea } = hasArrived ? scenes.after : scenes.before;
  const path = linePath(route);
  const invested = total + (hasArrived ? contribution : 0);

  return (
    <MapPlane focus={[1180, 270]}>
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
        <path d={path} fill="none" strokeWidth={20} strokeLinecap="round" style={{ stroke: "var(--scene-halo)", opacity: 0.55 }} />
        <path d={path} fill="none" strokeWidth={7} strokeLinecap="round" strokeDasharray="2 15" style={{ stroke: "var(--scene-boat)" }} />
        <Track path={path} length={sailed} width={11} color="var(--scene-sailed)" />
        {islands.map((island) => (
          <g key={island.id} className={cn("scene", hasArrived && island.id === "international" && "scene-grow")}>
            <Layers layers={island.layers} />
          </g>
        ))}
        <g className="scene">
          <Layers layers={boats} />
        </g>
      </PlaneSvg>
      {holdings.map(({ id, name, values }) => {
        const isDestination = id === "international";
        const value = values.reduce((sum, part) => sum + part, 0) + (isDestination && hasArrived ? contribution : 0);
        const detail = `${formatWhole(value)}, ${Math.round((value / invested) * 100)}%`;
        const [x, y] = isDestination && hasArrived ? GROWN_LABEL : PLACES[id].label;
        return <MapLabel key={id} box={{ x, y, ...measureLabel(name, detail) }} title={name} detail={detail} isActive={isDestination} />;
      })}
      <PlaneSvg className="z-20">
        <Compass {...positionAt(route, sailed)} />
      </PlaneSvg>
    </MapPlane>
  );
}
