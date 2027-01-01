/** Escolhe de que lado do marcador vai cada nome, para não cobrir as ruas, os outros marcadores nem os outros nomes. */
import type { Point, Rect } from "./geometry";

export type LabelSide = "left" | "right" | "above" | "below" | "above-left" | "above-right" | "below-left" | "below-right";

/** Na ordem de preferência. */
const SIDES: readonly LabelSide[] = ["left", "right", "above", "below", "above-left", "above-right", "below-left", "below-right"];

export const LABEL_HEIGHT = 50;
/** Do centro do marcador até o nome. */
export const LABEL_GAP = 31;
/** Nos cantos, o quanto o nome volta por cima do marcador. */
export const LABEL_CORNER = 14;

const ORDER_COST = 6;
const STREET_COST = 26;
const OVERLAP_COST = 120;
const OVERLAP_AREA_COST = 0.4;
const OUTSIDE_COST = 4000;
const STREET_CLEARANCE = 9;
const LABEL_CLEARANCE = 5;

function labelBox([x, y]: Point, width: number, side: LabelSide): Rect {
  const height = LABEL_HEIGHT;
  const above = y - LABEL_GAP - height;
  const below = y + LABEL_GAP;
  const toLeft = x - width + LABEL_CORNER;
  const toRight = x - LABEL_CORNER;
  const [left, top] = {
    left: [x - LABEL_GAP - width, y - height / 2],
    right: [x + LABEL_GAP, y - height / 2],
    above: [x - width / 2, above],
    below: [x - width / 2, below],
    "above-left": [toLeft, above],
    "above-right": [toRight, above],
    "below-left": [toLeft, below],
    "below-right": [toRight, below],
  }[side];
  return { x: left, y: top, width, height };
}

function overlapArea(a: Rect, b: Rect, clearance: number): number {
  const width = Math.min(a.x + a.width + clearance, b.x + b.width) - Math.max(a.x - clearance, b.x);
  const height = Math.min(a.y + a.height + clearance, b.y + b.height) - Math.max(a.y - clearance, b.y);
  return width > 0 && height > 0 ? width * height : 0;
}

function isInside([x, y]: Point, box: Rect, clearance: number): boolean {
  return x > box.x - clearance && x < box.x + box.width + clearance && y > box.y - clearance && y < box.y + box.height + clearance;
}

interface PlaceLabelsInput {
  pins: readonly { point: Point; width: number }[];
  /** O que os nomes não podem cobrir (os marcadores). */
  obstacles: readonly Rect[];
  streets: readonly Point[];
  bounds: Rect;
}

export function placeLabels({ pins, obstacles, streets, bounds }: PlaceLabelsInput): LabelSide[] {
  const taken = [...obstacles];

  return pins.map(({ point, width }) => {
    const options = SIDES.map((side, index) => {
      const box = labelBox(point, width, side);
      const onStreets = streets.filter((sample) => isInside(sample, box, STREET_CLEARANCE)).length;
      const overlaps = taken
        .map((other) => overlapArea(box, other, LABEL_CLEARANCE))
        .filter((area) => area > 0)
        .reduce((total, area) => total + OVERLAP_COST + area * OVERLAP_AREA_COST, 0);
      const isOutside =
        box.x < bounds.x || box.y < bounds.y || box.x + box.width > bounds.x + bounds.width || box.y + box.height > bounds.y + bounds.height;
      return { side, box, cost: index * ORDER_COST + onStreets * STREET_COST + overlaps + (isOutside ? OUTSIDE_COST : 0) };
    });
    const best = options.reduce((cheapest, option) => (option.cost < cheapest.cost ? option : cheapest));
    taken.push(best.box);
    return best.side;
  });
}
