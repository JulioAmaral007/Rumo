/** As contas de desenho dos parques do treino: pontos, curvas e os textos de `path` do SVG. Puro. */

export type Point = readonly [x: number, y: number];

/** Um retângulo no plano do parque. */
export interface Bounds {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** Um gerador que devolve sempre a mesma sequência para a mesma semente: o parque não muda a cada visita. */
export function createRandom(seed: number): () => number {
  let state = seed | 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

const round = (value: number) => Math.round(value * 10) / 10;

export function toLine(points: readonly Point[]): string {
  return "M" + points.map(([x, y]) => `${round(x)},${round(y)}`).join("L");
}

export function toShape(points: readonly Point[]): string {
  return toLine(points) + "Z";
}

export function toCircle(x: number, y: number, radius: number): string {
  const r = round(radius);
  const width = round(2 * radius);
  return `M${round(x - radius)},${round(y)}a${r},${r} 0 1 0 ${width},0a${r},${r} 0 1 0 ${-width},0Z`;
}

/** Põe um desenho feito em volta da origem no lugar, girado. */
export function createPlacer(x: number, y: number, angle: number): (u: number, v: number) => Point {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return (u, v) => [x + u * cos - v * sin, y + u * sin + v * cos];
}

export function createRect(x: number, y: number, width: number, height: number, angle = 0): Point[] {
  const place = createPlacer(x, y, angle);
  return [
    place(-width / 2, -height / 2),
    place(width / 2, -height / 2),
    place(width / 2, height / 2),
    place(-width / 2, height / 2),
  ];
}

/** Uma pista: duas retas e duas meias voltas. */
export function createOval(x: number, y: number, width: number, height: number, angle: number, steps = 24): Point[] {
  const place = createPlacer(x, y, angle);
  const radius = height / 2;
  const straight = (width - height) / 2;
  const points: Point[] = [];
  for (const [side, start] of [
    [1, -Math.PI / 2],
    [-1, Math.PI / 2],
  ]) {
    for (let step = 0; step <= steps; step++) {
      const turn = start + (Math.PI * step) / steps;
      points.push(place(side * straight + radius * Math.cos(turn), radius * Math.sin(turn)));
    }
  }
  return points;
}

/** Uma mancha de contorno irregular. */
export function createBlob(
  random: () => number,
  x: number,
  y: number,
  radiusX: number,
  radiusY: number,
  wobble: number
): Point[] {
  const phaseA = random() * 6;
  const phaseB = random() * 6;
  return Array.from({ length: 40 }, (_, index) => {
    const turn = (index / 40) * 2 * Math.PI;
    const reach = 1 + wobble * (Math.sin(3 * turn + phaseA) * 0.6 + Math.sin(5 * turn + phaseB) * 0.4);
    return [x + radiusX * reach * Math.cos(turn), y + radiusY * reach * Math.sin(turn)] as const;
  });
}

/** Afasta cada ponto do centro em `distance` (negativo aproxima). */
export function inflate(points: readonly Point[], x: number, y: number, distance: number): Point[] {
  return points.map(([px, py]) => {
    const length = Math.hypot(px - x, py - y) || 1;
    return [px + ((px - x) / length) * distance, py + ((py - y) / length) * distance];
  });
}

/** As esquinas de um caminho reto, arredondadas. */
export function roundCorners(points: readonly Point[], radius: number): Point[] {
  const result: Point[] = [points[0]];
  for (let index = 1; index < points.length - 1; index++) {
    const [before, corner, after] = [points[index - 1], points[index], points[index + 1]];
    const lengthIn = distanceBetween(before, corner);
    const lengthOut = distanceBetween(corner, after);
    const cut = Math.min(radius, lengthIn / 2, lengthOut / 2);
    const start = mix(corner, before, cut / lengthIn);
    const end = mix(corner, after, cut / lengthOut);
    for (let step = 0; step <= 8; step++) {
      const t = step / 8;
      result.push([
        (1 - t) * (1 - t) * start[0] + 2 * t * (1 - t) * corner[0] + t * t * end[0],
        (1 - t) * (1 - t) * start[1] + 2 * t * (1 - t) * corner[1] + t * t * end[1],
      ]);
    }
  }
  result.push(points[points.length - 1]);
  return result;
}

/** Uma curva suave que passa por todos os pontos (Catmull-Rom). */
export function smooth(points: readonly Point[]): Point[] {
  const STEPS = 14;
  const result: Point[] = [];
  for (let index = 0; index < points.length - 1; index++) {
    const b = points[index];
    const c = points[index + 1];
    const a = points[index - 1] ?? b;
    const d = points[index + 2] ?? c;
    for (let step = 0; step < STEPS; step++) {
      const t = step / STEPS;
      const at = (axis: 0 | 1) =>
        0.5 *
        (2 * b[axis] +
          (c[axis] - a[axis]) * t +
          (2 * a[axis] - 5 * b[axis] + 4 * c[axis] - d[axis]) * t * t +
          (3 * b[axis] - a[axis] - 3 * c[axis] + d[axis]) * t * t * t);
      result.push([at(0), at(1)]);
    }
  }
  result.push(points[points.length - 1]);
  return result;
}

function mix(from: Point, to: Point, share: number): Point {
  return [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share];
}

export function distanceBetween(a: Point, b: Point): number {
  return Math.hypot(b[0] - a[0], b[1] - a[1]);
}

/** O caminho com pontos a cada 14 unidades, para medir a distância até ele. */
export function densify(points: readonly Point[]): Point[] {
  const result: Point[] = [];
  for (let index = 1; index < points.length; index++) {
    const steps = Math.ceil(distanceBetween(points[index - 1], points[index]) / 14);
    for (let step = 0; step < steps; step++) result.push(mix(points[index - 1], points[index], step / steps));
  }
  return result;
}

export function isNear(points: readonly Point[], x: number, y: number, margin: number): boolean {
  return points.some((point) => Math.abs(point[0] - x) < margin && Math.abs(point[1] - y) < margin);
}

export function measureLength(points: readonly Point[]): number {
  let length = 0;
  for (let index = 1; index < points.length; index++) length += distanceBetween(points[index - 1], points[index]);
  return length;
}

export function getBounds(points: readonly Point[]): Bounds {
  const xs = points.map((point) => point[0]);
  const ys = points.map((point) => point[1]);
  return { left: Math.min(...xs), top: Math.min(...ys), right: Math.max(...xs), bottom: Math.max(...ys) };
}

/** Onde se está depois de andar `distance` pelo caminho, e para onde ele aponta (graus; 0 é para cima). */
export function getPointAt(points: readonly Point[], distance: number): { x: number; y: number; heading: number } {
  let left = Math.max(0, distance);
  let from = points[0];
  let to = points[1];
  for (let index = 1; index < points.length; index++) {
    from = points[index - 1];
    to = points[index];
    const length = distanceBetween(from, to);
    if (length > 0 && left <= length) return withHeading(mix(from, to, left / length), from, to);
    left -= length;
  }
  return withHeading(to, from, to);
}

function withHeading([x, y]: Point, from: Point, to: Point): { x: number; y: number; heading: number } {
  return { x, y, heading: (Math.atan2(to[1] - from[1], to[0] - from[0]) * 180) / Math.PI + 90 };
}
