import { memo, useMemo } from "react";

import type { ParkLayer } from "@/lib/workout/park/drawing";
import type { Bounds } from "@/lib/workout/park/geometry";
import { drawOuterHills, drawTrees } from "@/lib/workout/park/scenery";
import { getPark } from "@/lib/workout/park/scenes";
import type { SessionId } from "@/lib/workout/plan";

const paint = (tone: string | undefined) => (tone ? `var(--park-${tone})` : "none");

function Layers({ layers }: { layers: readonly ParkLayer[] }) {
  return layers.map(({ d, fill, stroke, width, opacity }, index) => (
    // A lista só é refeita inteira: a posição é a identidade da camada.
    <path key={index} d={d} style={{ fill: paint(fill), stroke: paint(stroke), strokeWidth: width, opacity }} />
  ));
}

interface ParkSceneryProps {
  session: SessionId;
  /** O que aparece na tela, no plano do parque. Números soltos, para o `memo` comparar. */
  left: number;
  top: number;
  right: number;
  bottom: number;
  quiet: Bounds;
}

/** O parque da ficha: gramado, construções, árvores e o caminho de terra. Só desenho. */
export const ParkScenery = memo(function ParkScenery({ session, left, top, right, bottom, quiet }: ParkSceneryProps) {
  const park = getPark(session);
  const hills = useMemo(() => drawOuterHills({ left, top, right, bottom }), [left, top, right, bottom]);
  const trees = useMemo(
    () => drawTrees(park, { left, top, right, bottom }, [quiet]),
    [park, left, top, right, bottom, quiet]
  );

  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <Layers layers={hills} />
      <Layers layers={park.ground} />
      <Layers layers={trees} />
      <Layers layers={park.top} />
    </g>
  );
});
