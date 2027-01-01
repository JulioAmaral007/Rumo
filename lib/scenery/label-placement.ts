/** Onde escrever o nome de cada lugar de um cenário: o lado mais livre em volta dele. */
import type { Point, Rect } from "./geometry";

export type LabelSide = "right" | "left" | "above" | "below" | "below-left" | "below-right" | "above-left" | "above-right";

export interface LabelRequest {
  x: number;
  y: number;
  width: number;
  height: number;
  /** A folga entre o ponto e o nome. */
  gap: number;
  /** Na ordem de preferência. */
  sides: readonly LabelSide[];
}

/** O quanto o nome recua do lado do ponto quando fica na diagonal dele. */
const CORNER_INSET = 14;
/** O custo de sair do cenário: só se não houver mesmo outro lugar. */
const OUT_OF_BOUNDS = 4000;

function boxAt(side: LabelSide, { x, y, width, height, gap }: LabelRequest): Rect {
  const at = (left: number, top: number): Rect => ({ x: left, y: top, width, height });
  switch (side) {
    case "right":
      return at(x + gap, y - height / 2);
    case "left":
      return at(x - gap - width, y - height / 2);
    case "above":
      return at(x - width / 2, y - gap - height);
    case "below":
      return at(x - width / 2, y + gap);
    case "below-left":
      return at(x - width + CORNER_INSET, y + gap);
    case "below-right":
      return at(x - CORNER_INSET, y + gap);
    case "above-left":
      return at(x - width + CORNER_INSET, y - gap - height);
    case "above-right":
      return at(x - CORNER_INSET, y - gap - height);
  }
}

/** A área em que dois retângulos se cobrem, com uma folga em volta do primeiro. */
function overlap(a: Rect, b: Rect, margin: number): number {
  const width = Math.min(a.x + a.width + margin, b.x + b.width) - Math.max(a.x - margin, b.x);
  const height = Math.min(a.y + a.height + margin, b.y + b.height) - Math.max(a.y - margin, b.y);
  return width > 0 && height > 0 ? width * height : 0;
}

interface Surroundings {
  /** Onde os nomes podem ficar. */
  bounds: Rect;
  /** O que não cobrir. */
  taken: readonly Rect[];
  /** Os pontos do caminho, que é melhor deixar à vista. */
  line: readonly Point[];
}

/** O melhor lado para um nome, dado o que já está em volta. */
function pickBox(request: LabelRequest, { bounds, taken, line }: Surroundings): Rect {
  let best = boxAt(request.sides[0] ?? "below", request);
  let bestCost = Number.POSITIVE_INFINITY;
  request.sides.forEach((side, order) => {
    const box = boxAt(side, request);
    let cost = order * 6;
    for (const [x, y] of line) {
      if (x > box.x - 9 && x < box.x + box.width + 9 && y > box.y - 9 && y < box.y + box.height + 9) cost += 26;
    }
    for (const other of taken) {
      const shared = overlap(box, other, 5);
      if (shared > 0) cost += 120 + shared * 0.4;
    }
    const isOut =
      box.x < bounds.x ||
      box.y < bounds.y ||
      box.x + box.width > bounds.x + bounds.width ||
      box.y + box.height > bounds.y + bounds.height;
    if (isOut) cost += OUT_OF_BOUNDS;
    if (cost < bestCost) {
      bestCost = cost;
      best = box;
    }
  });
  // Nunca cortado pela borda, nem no pior caso.
  return {
    ...best,
    x: Math.min(Math.max(best.x, bounds.x), Math.max(bounds.x + bounds.width - best.width, bounds.x)),
    y: Math.min(Math.max(best.y, bounds.y), Math.max(bounds.y + bounds.height - best.height, bounds.y)),
  };
}

/** Devolve uma função que escolhe o lugar de um nome por vez: cada um que entra vira obstáculo dos próximos. */
export function createLabelPlacer(bounds: Rect, taken: readonly Rect[], line: readonly Point[]) {
  const occupied = [...taken];
  return (request: LabelRequest): Rect => {
    const box = pickBox(request, { bounds, taken: occupied, line });
    occupied.push(box);
    return box;
  };
}

/** Quantas vezes os nomes revêem o lugar: na prática, eles param de mudar em duas ou três. */
const REVIEW_ROUNDS = 5;

/** O lugar de todos os nomes juntos: depois da primeira escolha, cada um revê a sua sabendo onde os outros ficaram. */
export function placeAllLabels(requests: readonly LabelRequest[], { bounds, taken, line }: Surroundings): Rect[] {
  const place = createLabelPlacer(bounds, taken, line);
  const boxes = requests.map(place);
  for (let round = 0; round < REVIEW_ROUNDS; round++) {
    requests.forEach((request, index) => {
      const others = boxes.filter((_, other) => other !== index);
      boxes[index] = pickBox(request, { bounds, taken: [...taken, ...others], line });
    });
  }
  return boxes;
}
