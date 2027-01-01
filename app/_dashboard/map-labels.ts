/** De que lado da parada fica cada nome no mapa: o que menos cobre a rota, os cards e os outros nomes. */
import type { Point } from "@/lib/salary-map/geometry";

export type LabelSide =
  | "right"
  | "left"
  | "above"
  | "below"
  | "below-right"
  | "below-left"
  | "above-right"
  | "above-left";

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface LabelRequest {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  /** Do centro da parada até o nome. */
  gap: number;
  sides?: readonly LabelSide[];
}

const ALL_SIDES: readonly LabelSide[] = [
  "right",
  "left",
  "above",
  "below",
  "below-right",
  "below-left",
  "above-right",
  "above-left",
];

/** Quanto pesa cada estorvo, na escolha do lado. */
const COST = { order: 6, route: 26, overlap: 220, area: 0.6, outside: 900 } as const;
const ROUTE_CLEARANCE = 9;
const BOX_CLEARANCE = 5;
/** Nos cantos, o nome começa um pouco para dentro da parada. */
const CORNER_INSET = 14;
const PASSES = 3;

function placeAt({ x, y, width, height, gap }: LabelRequest, side: LabelSide): Box {
  const [above, below] = [y - gap - height, y + gap];
  const [toRight, toLeft] = [x - CORNER_INSET, x - width + CORNER_INSET];
  const [left, top] = {
    right: [x + gap, y - height / 2],
    left: [x - gap - width, y - height / 2],
    above: [x - width / 2, above],
    below: [x - width / 2, below],
    "below-right": [toRight, below],
    "below-left": [toLeft, below],
    "above-right": [toRight, above],
    "above-left": [toLeft, above],
  }[side];
  return { x: left, y: top, width, height };
}

function overlap(a: Box, b: Box): number {
  const width = Math.min(a.x + a.width + BOX_CLEARANCE, b.x + b.width) - Math.max(a.x - BOX_CLEARANCE, b.x);
  const height = Math.min(a.y + a.height + BOX_CLEARANCE, b.y + b.height) - Math.max(a.y - BOX_CLEARANCE, b.y);
  return width > 0 && height > 0 ? width * height : 0;
}

interface PlaceLabelsInput {
  labels: readonly LabelRequest[];
  /** O que não se pode cobrir: cards, paradas, a seta e a chegada. */
  obstacles: readonly Box[];
  /** Pontos ao longo da rota. */
  route: readonly Point[];
  /** O que está à vista. */
  visible: { left: number; right: number; top: number; bottom: number };
}

export function placeLabels({ labels, obstacles, route, visible }: PlaceLabelsInput): Record<string, LabelSide> {
  const chosen = new Map<string, { side: LabelSide; box: Box }>();

  // Mais de uma volta: cada nome se acomoda sabendo onde os outros ficaram.
  for (let pass = 0; pass < PASSES; pass++) {
    for (const label of labels) {
      const others = [...chosen].filter(([id]) => id !== label.id).map(([, { box }]) => box);
      const taken = [...obstacles, ...others];
      let best: { side: LabelSide; box: Box; cost: number } | null = null;
      (label.sides ?? ALL_SIDES).forEach((side, order) => {
        const box = placeAt(label, side);
        let cost = order * COST.order;
        for (const [x, y] of route) {
          const isOver =
            x > box.x - ROUTE_CLEARANCE &&
            x < box.x + box.width + ROUTE_CLEARANCE &&
            y > box.y - ROUTE_CLEARANCE &&
            y < box.y + box.height + ROUTE_CLEARANCE;
          if (isOver) cost += COST.route;
        }
        for (const other of taken) {
          const area = overlap(box, other);
          if (area > 0) cost += COST.overlap + area * COST.area;
        }
        if (box.x < visible.left || box.x + box.width > visible.right) cost += COST.outside;
        if (box.y < visible.top || box.y + box.height > visible.bottom) cost += COST.outside;
        if (!best || cost < best.cost) best = { side, box, cost };
      });
      if (best) chosen.set(label.id, best);
    }
  }
  return Object.fromEntries([...chosen].map(([id, { side }]) => [id, side]));
}
