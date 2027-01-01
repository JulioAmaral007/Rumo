import { memo, useMemo } from "react";

import { drawSalaryMap } from "@/lib/salary-map";
import type { Bounds } from "@/lib/salary-map/geometry";
import type { ColorPair } from "@/lib/salary-map/palettes";
import type { MapLayer } from "@/lib/salary-map/sheet";

/** O par de cores da ilustração, escolhido pelo tema da página (`color-scheme`, em globals.css). */
export const mapColor = ([light, dark]: ColorPair) => `light-dark(${light}, ${dark})`;

function Layers({ layers }: { layers: readonly MapLayer[] }) {
  return layers.map(({ path, fill, stroke, width, opacity }, index) => (
    // A lista só é refeita inteira: a posição é a identidade da camada.
    <path
      key={index}
      d={path}
      style={{ fill: fill ? mapColor(fill) : "none", stroke: stroke ? mapColor(stroke) : "none" }}
      strokeWidth={width}
      opacity={opacity}
    />
  ));
}

interface MapTerrainProps extends Bounds {
  /** 0 = janeiro. */
  monthIndex: number;
  /** A rota, entre a paisagem e o que passa por cima dela. */
  children?: React.ReactNode;
}

const Landscape = memo(function Landscape({ monthIndex, part, ...bounds }: Bounds & { monthIndex: number; part: "layers" | "overlay" }) {
  const { minX, minY, maxX, maxY } = bounds;
  const drawing = useMemo(() => drawSalaryMap(monthIndex, { minX, minY, maxX, maxY }), [monthIndex, minX, minY, maxX, maxY]);
  return <Layers layers={drawing[part]} />;
});

/** A paisagem do mês no pedaço pedido, em pixels do mapa. Só desenho. */
export function MapTerrain({ monthIndex, minX, minY, maxX, maxY, children }: MapTerrainProps) {
  const bounds = { minX, minY, maxX, maxY };
  return (
    <>
      <g key={monthIndex} strokeLinejoin="round" strokeLinecap="round" className="animate-fade">
        <Landscape monthIndex={monthIndex} part="layers" {...bounds} />
      </g>
      {children}
      <g strokeLinejoin="round">
        <Landscape monthIndex={monthIndex} part="overlay" {...bounds} />
      </g>
    </>
  );
}
