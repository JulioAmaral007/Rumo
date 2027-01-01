/** A geometria do mapa da casa: pontos, caminhos de SVG e a malha das ruas. Tudo em unidades do mapa, sem tela. */

export type Point = readonly [x: number, y: number];

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** O tamanho de uma quadra, de meio a meio de rua. */
const BLOCK_WIDTH = 132;
const BLOCK_HEIGHT = 104;
/** A cidade é levemente girada. */
export const CITY_ANGLE = (-8 * Math.PI) / 180;
const ORIGIN: Point = [43, 191];
const COS = Math.cos(CITY_ANGLE);
const SIN = Math.sin(CITY_ANGLE);

/** Metade da largura de uma rua, como fração da quadra. */
const HALF_STREET = 14;
export const STREET_U = HALF_STREET / BLOCK_WIDTH;
export const STREET_V = HALF_STREET / BLOCK_HEIGHT;
/** A quadra é mais larga do que alta: quem a divide precisa saber qual lado é o maior. */
export const BLOCK_RATIO = BLOCK_WIDTH / BLOCK_HEIGHT;

/** Esquina `(u, v)` da malha → ponto do mapa. */
export function gridPoint(u: number, v: number): Point {
  const x = u * BLOCK_WIDTH;
  const y = v * BLOCK_HEIGHT;
  return [ORIGIN[0] + x * COS - y * SIN, ORIGIN[1] + x * SIN + y * COS];
}

/** As quadras que aparecem numa área do mapa, em esquinas inteiras. */
export function gridRange(area: Rect): { fromU: number; toU: number; fromV: number; toV: number } {
  const corners = [
    [area.x, area.y],
    [area.x + area.width, area.y],
    [area.x, area.y + area.height],
    [area.x + area.width, area.y + area.height],
  ].map(([x, y]) => {
    const dx = x - ORIGIN[0];
    const dy = y - ORIGIN[1];
    return [(dx * COS + dy * SIN) / BLOCK_WIDTH, (dy * COS - dx * SIN) / BLOCK_HEIGHT];
  });
  const us = corners.map(([u]) => u);
  const vs = corners.map(([, v]) => v);
  return {
    fromU: Math.floor(Math.min(...us)),
    toU: Math.floor(Math.max(...us)),
    fromV: Math.floor(Math.min(...vs)),
    toV: Math.floor(Math.max(...vs)),
  };
}

/** `(x, y)` a partir de um ponto, no eixo girado da cidade. */
export function offsetFrom(origin: Point, x: number, y: number): Point {
  return [origin[0] + x * COS - y * SIN, origin[1] + x * SIN + y * COS];
}

/** Um retângulo no eixo da cidade, pelo centro. */
export function rectAt(origin: Point, x: number, y: number, width: number, height: number): Point[] {
  const halfWidth = width / 2;
  const halfHeight = height / 2;
  return [
    offsetFrom(origin, x - halfWidth, y - halfHeight),
    offsetFrom(origin, x + halfWidth, y - halfHeight),
    offsetFrom(origin, x + halfWidth, y + halfHeight),
    offsetFrom(origin, x - halfWidth, y + halfHeight),
  ];
}

/** O mesmo contorno, `height` acima: o telhado de um prédio. */
export function lift(points: Point[], height: number): Point[] {
  return points.map(([x, y]) => [x, y - height]);
}

const round = (value: number) => Math.round(value * 10) / 10;

export function linePath(points: readonly Point[]): string {
  return `M${points.map(([x, y]) => `${round(x)},${round(y)}`).join("L")}`;
}

export function polygonPath(points: readonly Point[]): string {
  return `${linePath(points)}Z`;
}

export function circlePath(x: number, y: number, radius: number): string {
  const r = round(radius);
  return `M${round(x - radius)},${round(y)}a${r},${r} 0 1 0 ${round(2 * radius)},0a${r},${r} 0 1 0 ${round(-2 * radius)},0Z`;
}

const CORNER_STEPS = 8;

/** Os pontos de um caminho com as esquinas arredondadas. */
export function roundCorners(points: readonly Point[], radius: number): Point[] {
  const rounded: Point[] = [points[0]];
  for (let index = 1; index < points.length - 1; index++) {
    const before = points[index - 1];
    const corner = points[index];
    const after = points[index + 1];
    const inLength = distance(before, corner);
    const outLength = distance(corner, after);
    const cut = Math.min(radius, inLength / 2, outLength / 2);
    const start = between(corner, before, cut / inLength);
    const end = between(corner, after, cut / outLength);
    for (let step = 0; step <= CORNER_STEPS; step++) {
      const t = step / CORNER_STEPS;
      rounded.push(between(between(start, corner, t), between(corner, end, t), t));
    }
  }
  rounded.push(points[points.length - 1]);
  return rounded;
}

export function distance(a: Point, b: Point): number {
  return Math.hypot(b[0] - a[0], b[1] - a[1]);
}

function between(a: Point, b: Point, t: number): Point {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

export function pathLength(points: readonly Point[]): number {
  return points.slice(1).reduce((total, point, index) => total + distance(points[index], point), 0);
}

export interface PathSpot {
  point: Point;
  /** A direção do caminho ali, em graus. */
  angle: number;
}

/** O ponto a `length` do começo do caminho (ou o fim, se ele acabar antes). */
export function spotAt(points: readonly Point[], length: number): PathSpot {
  let left = Math.max(0, length);
  let spot: PathSpot = { point: points[0], angle: 0 };
  for (let index = 1; index < points.length; index++) {
    const from = points[index - 1];
    const to = points[index];
    const segment = distance(from, to);
    if (segment === 0) continue;
    const angle = (Math.atan2(to[1] - from[1], to[0] - from[0]) * 180) / Math.PI;
    if (left <= segment) return { point: between(from, to, left / segment), angle };
    left -= segment;
    spot = { point: to, angle };
  }
  return spot;
}
