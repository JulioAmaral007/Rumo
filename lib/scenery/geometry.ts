/** A geometria dos cenários desenhados em SVG (o mapa do patrimônio e a estrada da renda). Tudo puro e determinístico. */

export type Point = readonly [x: number, y: number];

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Sorteio com semente (mulberry32): o mesmo cenário em toda visita. */
export function createRandom(seed: number): () => number {
  let state = seed | 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** Uma casa decimal basta na tela e encurta os caminhos. */
const fixed = (value: number) => Math.round(value * 10) / 10;

export function linePath(points: readonly Point[]): string {
  if (points.length === 0) return "";
  return `M${points.map(([x, y]) => `${fixed(x)},${fixed(y)}`).join("L")}`;
}

export function polygonPath(points: readonly Point[]): string {
  return points.length === 0 ? "" : `${linePath(points)}Z`;
}

export function circlePath(x: number, y: number, radius: number): string {
  const r = fixed(radius);
  const diameter = fixed(2 * radius);
  return `M${fixed(x - radius)},${fixed(y)}a${r},${r} 0 1 0 ${diameter},0a${r},${r} 0 1 0 ${-diameter},0Z`;
}

/** Um contorno irregular em volta de um ponto: ilhas, colinas, lagos. */
export function blob(seed: number, x: number, y: number, radiusX: number, radiusY: number, wobble: number): Point[] {
  const random = createRandom(seed);
  const phaseA = random() * 6;
  const phaseB = random() * 6;
  const sides = 40;
  return Array.from({ length: sides }, (_, index) => {
    const angle = (index / sides) * 2 * Math.PI;
    const factor = 1 + wobble * (Math.sin(3 * angle + phaseA) * 0.6 + Math.sin(5 * angle + phaseB) * 0.4);
    return [x + radiusX * factor * Math.cos(angle), y + radiusY * factor * Math.sin(angle)];
  });
}

/** Curva suave que passa por todos os pontos (Catmull-Rom). */
export function smoothCurve(points: readonly Point[], steps = 14): Point[] {
  const curve: Point[] = [];
  for (let index = 0; index < points.length - 1; index++) {
    const before = points[Math.max(index - 1, 0)];
    const from = points[index];
    const to = points[index + 1];
    const after = points[Math.min(index + 2, points.length - 1)];
    for (let step = 0; step < steps; step++) {
      const t = step / steps;
      const at = (axis: 0 | 1) =>
        0.5 *
        (2 * from[axis] +
          (to[axis] - before[axis]) * t +
          (2 * before[axis] - 5 * from[axis] + 4 * to[axis] - after[axis]) * t * t +
          (3 * from[axis] - before[axis] - 3 * to[axis] + after[axis]) * t * t * t);
      curve.push([at(0), at(1)]);
    }
  }
  const last = points.at(-1);
  return last ? [...curve, last] : curve;
}

const distance = (a: Point, b: Point) => Math.hypot(b[0] - a[0], b[1] - a[1]);

/** Pontos a cada poucos pixels ao longo da linha, para saber o que está perto dela. */
export function densify(points: readonly Point[], step = 14): Point[] {
  const dense: Point[] = [];
  for (let index = 1; index < points.length; index++) {
    const from = points[index - 1];
    const to = points[index];
    const count = Math.max(Math.ceil(distance(from, to) / step), 1);
    for (let part = 0; part < count; part++) {
      const t = part / count;
      dense.push([from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t]);
    }
  }
  const last = points.at(-1);
  return last ? [...dense, last] : dense;
}

export function measureLine(points: readonly Point[]): number {
  let length = 0;
  for (let index = 1; index < points.length; index++) length += distance(points[index - 1], points[index]);
  return length;
}

export interface PathPosition {
  x: number;
  y: number;
  /** Para onde a linha segue, em graus; 0 aponta para cima. */
  angle: number;
}

/** Onde se está depois de andar `walked` pixels pela linha. */
export function positionAt(points: readonly Point[], walked: number): PathPosition {
  const headingOf = (from: Point, to: Point) => (Math.atan2(to[1] - from[1], to[0] - from[0]) * 180) / Math.PI + 90;
  if (points.length < 2) return { x: points[0]?.[0] ?? 0, y: points[0]?.[1] ?? 0, angle: 0 };

  let left = Math.max(walked, 0);
  for (let index = 1; index < points.length; index++) {
    const from = points[index - 1];
    const to = points[index];
    const length = distance(from, to);
    if (length > 0 && left <= length) {
      const t = left / length;
      return { x: from[0] + (to[0] - from[0]) * t, y: from[1] + (to[1] - from[1]) * t, angle: headingOf(from, to) };
    }
    left -= length;
  }
  const from = points[points.length - 2];
  const to = points[points.length - 1];
  return { x: to[0], y: to[1], angle: headingOf(from, to) };
}

export function isInside(polygon: readonly Point[], x: number, y: number): boolean {
  let inside = false;
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index++) {
    const a = polygon[index];
    const b = polygon[previous];
    if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}

export function polygonArea(polygon: readonly Point[]): number {
  let sum = 0;
  polygon.forEach((point, index) => {
    const next = polygon[(index + 1) % polygon.length];
    sum += point[0] * next[1] - next[0] * point[1];
  });
  return Math.abs(sum / 2);
}

/** Um retângulo girado em volta do centro. */
export function rotatedRect(x: number, y: number, width: number, height: number, angle = 0): Point[] {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const corners: Point[] = [
    [-width / 2, -height / 2],
    [width / 2, -height / 2],
    [width / 2, height / 2],
    [-width / 2, height / 2],
  ];
  return corners.map(([dx, dy]) => [x + dx * cos - dy * sin, y + dx * sin + dy * cos]);
}

/** Afasta o contorno do centro (ou aproxima, com margem negativa). */
export function inflate(polygon: readonly Point[], x: number, y: number, margin: number): Point[] {
  return polygon.map(([px, py]) => {
    const dx = px - x;
    const dy = py - y;
    const length = Math.hypot(dx, dy) || 1;
    return [px + (dx / length) * margin, py + (dy / length) * margin];
  });
}

/** Pontos sorteados dentro do contorno, sem ficar colados uns nos outros. */
export function scatterInside(random: () => number, polygon: readonly Point[], count: number, gap: number): Point[] {
  const xs = polygon.map(([x]) => x);
  const ys = polygon.map(([, y]) => y);
  const left = Math.min(...xs);
  const top = Math.min(...ys);
  const width = Math.max(...xs) - left;
  const height = Math.max(...ys) - top;
  const spots: Point[] = [];
  for (let attempt = 0; attempt < count * 12 && spots.length < count; attempt++) {
    const spot: Point = [left + random() * width, top + random() * height];
    if (isInside(polygon, spot[0], spot[1]) && spots.every((other) => distance(other, spot) >= gap)) spots.push(spot);
  }
  return spots;
}

export function isNear(points: readonly Point[], x: number, y: number, margin: number): boolean {
  return points.some(([px, py]) => Math.abs(px - x) < margin && Math.abs(py - y) < margin);
}
