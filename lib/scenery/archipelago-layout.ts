/**
 * Onde cada ilha fica no mapa. A área de uma ilha é o valor dela; a posição parte de um lugar preferido (o do design)
 * e as ilhas se empurram até nenhuma encostar em outra, nem no que está por cima do mapa.
 */
import type { Point, Rect } from "./geometry";

export interface LayoutIsland<Id extends string> {
  id: Id;
  /** Os pedaços de terra (um por ativo), do maior para o menor. */
  parts: readonly { id: string; value: number }[];
}

export interface PlacedPart {
  id: string;
  x: number;
  y: number;
  radius: number;
}

export interface PlacedIsland<Id extends string> {
  id: Id;
  x: number;
  y: number;
  /** O círculo que envolve todos os pedaços. */
  radius: number;
  parts: PlacedPart[];
}

export interface ArchipelagoLayout<Id extends string> {
  islands: PlacedIsland<Id>[];
  /** Pixels quadrados por real: guardado para uma ilha poder crescer sem mudar a escala das outras. */
  areaPerReal: number;
}

interface LayoutInput<Id extends string> {
  islands: readonly LayoutIsland<Id>[];
  /** O mar livre: as ilhas não saem dele. */
  free: Rect;
  /** O que cobre um pedaço do mar livre. */
  blocked: readonly Rect[];
  /** A folga entre as ilhas. */
  gap: number;
  /** Um arranjo anterior, do qual partir (os mesmos lugares e a mesma escala). */
  previous?: ArchipelagoLayout<Id>;
}

/** Os lugares preferidos, da ilha maior para a menor, em frações do mar livre. */
const ANCHORS: readonly Point[] = [
  [0.27, 0.4],
  [0.67, 0.72],
  [0.76, 0.27],
  [0.92, 0.62],
  [0.52, 0.12],
  [0.3, 0.92],
  [0.5, 0.92],
];

/** Quanto do mar livre as ilhas ocupam, no máximo. */
const LAND_SHARE = 0.25;
/** Abaixo disto uma ilha não se vê nem se toca. */
const MIN_RADIUS = 11;
/** O contorno é irregular: passa um pouco do círculo de mesma área. */
const OUTLINE = 1.14;
/** A faixa de areia entre dois pedaços da mesma ilha. */
const PART_GAP = 9;
const RELAX_STEPS = 260;
/** Até quantos pixels duas ilhas podem ficar mais perto que a folga. */
const TOLERANCE = 6;
const SHRINK = 0.92;
const MAX_ATTEMPTS = 14;

interface Circle {
  x: number;
  y: number;
  radius: number;
}

const isFree = (circle: Circle, placed: readonly Circle[]) =>
  placed.every((other) => Math.hypot(other.x - circle.x, other.y - circle.y) >= other.radius + circle.radius + PART_GAP - 0.01);

/** Junta os pedaços de uma ilha: cada um encosta nos que já estão lá, o mais perto possível do meio. */
function packParts(radii: readonly number[]): Circle[] {
  const placed: Circle[] = [];
  for (const radius of radii) {
    if (placed.length === 0) {
      placed.push({ x: 0, y: 0, radius });
      continue;
    }
    const weight = placed.reduce((sum, item) => sum + item.radius ** 2, 0);
    const centerX = placed.reduce((sum, item) => sum + item.x * item.radius ** 2, 0) / weight;
    const centerY = placed.reduce((sum, item) => sum + item.y * item.radius ** 2, 0) / weight;
    let best: Circle | null = null;
    let bestDistance = Number.POSITIVE_INFINITY;
    for (const anchor of placed) {
      const reach = anchor.radius + radius + PART_GAP;
      for (let turn = 0; turn < 36; turn++) {
        const angle = (turn / 36) * 2 * Math.PI + 0.3;
        const spot = { x: anchor.x + reach * Math.cos(angle), y: anchor.y + reach * Math.sin(angle), radius };
        const fromCenter = Math.hypot(spot.x - centerX, spot.y - centerY);
        if (fromCenter < bestDistance && isFree(spot, placed)) {
          best = spot;
          bestDistance = fromCenter;
        }
      }
    }
    placed.push(best ?? { x: placed.length * radius * 3, y: 0, radius });
  }
  // O centro passa a ser o da caixa, para o círculo em volta ser o menor possível.
  const left = Math.min(...placed.map((item) => item.x - item.radius));
  const right = Math.max(...placed.map((item) => item.x + item.radius));
  const top = Math.min(...placed.map((item) => item.y - item.radius));
  const bottom = Math.max(...placed.map((item) => item.y + item.radius));
  return placed.map((item) => ({ ...item, x: item.x - (left + right) / 2, y: item.y - (top + bottom) / 2 }));
}

/** Tira um círculo de cima de um retângulo, pelo caminho mais curto. */
function pushOut(circle: Circle, rect: Rect): void {
  const nearestX = Math.min(Math.max(circle.x, rect.x), rect.x + rect.width);
  const nearestY = Math.min(Math.max(circle.y, rect.y), rect.y + rect.height);
  const dx = circle.x - nearestX;
  const dy = circle.y - nearestY;
  const distance = Math.hypot(dx, dy);
  if (distance >= circle.radius) return;
  if (distance > 0) {
    circle.x = nearestX + (dx / distance) * circle.radius;
    circle.y = nearestY + (dy / distance) * circle.radius;
    return;
  }
  // O centro está dentro do retângulo: sai pela borda mais próxima.
  const exits = [
    { away: circle.x - rect.x, apply: () => (circle.x = rect.x - circle.radius) },
    { away: rect.x + rect.width - circle.x, apply: () => (circle.x = rect.x + rect.width + circle.radius) },
    { away: circle.y - rect.y, apply: () => (circle.y = rect.y - circle.radius) },
    { away: rect.y + rect.height - circle.y, apply: () => (circle.y = rect.y + rect.height + circle.radius) },
  ];
  exits.sort((a, b) => a.away - b.away)[0].apply();
}

function clampInto(circle: Circle, free: Rect): void {
  const clamp = (value: number, from: number, size: number) =>
    size < circle.radius * 2 ? from + size / 2 : Math.min(Math.max(value, from + circle.radius), from + size - circle.radius);
  circle.x = clamp(circle.x, free.x, free.width);
  circle.y = clamp(circle.y, free.y, free.height);
}

/** Empurra as ilhas até caberem; devolve o maior encontro que sobrou, em pixels. */
function relax(circles: Circle[], homes: readonly Point[], free: Rect, blocked: readonly Rect[], gap: number): number {
  for (let step = 0; step < RELAX_STEPS; step++) {
    // A volta ao lugar preferido perde força: no fim, só a folga entre as ilhas conta.
    const pull = 0.06 * (1 - step / RELAX_STEPS);
    circles.forEach((circle, index) => {
      circle.x += (homes[index][0] - circle.x) * pull;
      circle.y += (homes[index][1] - circle.y) * pull;
    });
    for (let first = 0; first < circles.length; first++) {
      for (let second = first + 1; second < circles.length; second++) {
        const a = circles[first];
        const b = circles[second];
        const dx = b.x - a.x || 0.01;
        const dy = b.y - a.y || 0.01;
        const distance = Math.hypot(dx, dy);
        const missing = a.radius + b.radius + gap - distance;
        if (missing <= 0) continue;
        // A menor cede mais.
        const shareA = b.radius ** 2 / (a.radius ** 2 + b.radius ** 2);
        a.x -= (dx / distance) * missing * shareA;
        a.y -= (dy / distance) * missing * shareA;
        b.x += (dx / distance) * missing * (1 - shareA);
        b.y += (dy / distance) * missing * (1 - shareA);
      }
    }
    for (const circle of circles) {
      for (const rect of blocked) pushOut(circle, rect);
      clampInto(circle, free);
    }
  }
  let worst = 0;
  circles.forEach((a, first) => {
    if (a.radius * 2 > Math.min(free.width, free.height)) worst = Math.max(worst, a.radius * 2 - Math.min(free.width, free.height));
    for (const b of circles.slice(first + 1)) {
      worst = Math.max(worst, a.radius + b.radius + gap - Math.hypot(b.x - a.x, b.y - a.y));
    }
  });
  return worst;
}

export function layoutArchipelago<Id extends string>(input: LayoutInput<Id>): ArchipelagoLayout<Id> {
  const { islands, free, blocked, gap, previous } = input;
  const total = islands.reduce((sum, island) => sum + island.parts.reduce((value, part) => value + part.value, 0), 0);
  if (total <= 0) return { islands: [], areaPerReal: 0 };

  const homes = islands.map<Point>((island, index) => {
    const before = previous?.islands.find((item) => item.id === island.id);
    if (before) return [before.x, before.y];
    const [x, y] = ANCHORS[index % ANCHORS.length];
    return [free.x + free.width * x, free.y + free.height * y];
  });

  let areaPerReal = previous?.areaPerReal ?? (free.width * free.height * LAND_SHARE) / total;
  for (let attempt = 0; ; attempt++) {
    const scale = areaPerReal;
    const packed = islands.map((island) =>
      packParts(island.parts.map((part) => Math.max(Math.sqrt((part.value * scale) / Math.PI), MIN_RADIUS) * OUTLINE))
    );
    const circles = packed.map<Circle>((parts, index) => ({
      x: homes[index][0],
      y: homes[index][1],
      radius: Math.max(...parts.map((part) => Math.hypot(part.x, part.y) + part.radius)),
    }));
    const worst = relax(circles, homes, free, blocked, gap);
    if (worst > TOLERANCE && attempt < MAX_ATTEMPTS) {
      areaPerReal *= SHRINK;
      continue;
    }
    return {
      areaPerReal,
      islands: islands.map((island, index) => ({
        id: island.id,
        x: circles[index].x,
        y: circles[index].y,
        radius: circles[index].radius,
        parts: packed[index].map((part, partIndex) => ({
          id: island.parts[partIndex].id,
          x: circles[index].x + part.x,
          y: circles[index].y + part.y,
          radius: part.radius / OUTLINE,
        })),
      })),
    };
  }
}
