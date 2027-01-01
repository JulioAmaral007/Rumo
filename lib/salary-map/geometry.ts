/** As contas de desenho dos mapas do mês: pontos, caminhos em SVG e um acaso que se repete sempre igual. */

export type Point = readonly [x: number, y: number];

export interface Bounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export type Random = () => number;

/** O acaso com semente: a mesma semente desenha sempre o mesmo mapa. */
export function seededRandom(seed: number): Random {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * O acaso de um pedaço do mapa (uma quadra, um ladrilho). Cada pedaço tem o seu, então mostrar mais ou menos terreno
 * (a janela mudou de tamanho) não muda os que já estavam na tela.
 */
export function randomAt(seed: number, column: number, row: number): Random {
  return seededRandom(Math.imul(seed, 73856093) ^ Math.imul(column + 512, 19349663) ^ Math.imul(row + 512, 83492791));
}

const fixed = (value: number) => Math.round(value * 10) / 10;

export function line(points: readonly Point[]): string {
  return `M${points.map(([x, y]) => `${fixed(x)},${fixed(y)}`).join("L")}`;
}

export function polygon(points: readonly Point[]): string {
  return `${line(points)}Z`;
}

export function circle(x: number, y: number, radius: number): string {
  const r = fixed(radius);
  return `M${fixed(x - radius)},${fixed(y)}a${r},${r} 0 1 0 ${fixed(2 * radius)},0a${r},${r} 0 1 0 ${fixed(-2 * radius)},0Z`;
}

/** Uma linha de cantos retos com as esquinas arredondadas. */
export function roundCorners(points: readonly Point[], radius: number): Point[] {
  const result: Point[] = [points[0]];
  for (let index = 1; index < points.length - 1; index++) {
    const [before, corner, after] = [points[index - 1], points[index], points[index + 1]];
    const entry = Math.hypot(corner[0] - before[0], corner[1] - before[1]);
    const exit = Math.hypot(after[0] - corner[0], after[1] - corner[1]);
    const reach = Math.min(radius, entry / 2, exit / 2);
    const from: Point = [
      corner[0] - ((corner[0] - before[0]) / entry) * reach,
      corner[1] - ((corner[1] - before[1]) / entry) * reach,
    ];
    const to: Point = [
      corner[0] + ((after[0] - corner[0]) / exit) * reach,
      corner[1] + ((after[1] - corner[1]) / exit) * reach,
    ];
    for (let step = 0; step <= 8; step++) {
      const t = step / 8;
      const bend = (axis: 0 | 1) => (1 - t) ** 2 * from[axis] + 2 * t * (1 - t) * corner[axis] + t ** 2 * to[axis];
      result.push([bend(0), bend(1)]);
    }
  }
  result.push(points[points.length - 1]);
  return result;
}

/** Uma curva suave que passa por todos os pontos (Catmull-Rom). */
export function smoothCurve(points: readonly Point[]): Point[] {
  const result: Point[] = [];
  for (let index = 0; index < points.length - 1; index++) {
    const a = points[index - 1] ?? points[index];
    const b = points[index];
    const c = points[index + 1];
    const d = points[index + 2] ?? c;
    for (let step = 0; step < 14; step++) {
      const t = step / 14;
      const at = (axis: 0 | 1) =>
        0.5 *
        (2 * b[axis] +
          (c[axis] - a[axis]) * t +
          (2 * a[axis] - 5 * b[axis] + 4 * c[axis] - d[axis]) * t ** 2 +
          (3 * b[axis] - a[axis] - 3 * c[axis] + d[axis]) * t ** 3);
      result.push([at(0), at(1)]);
    }
  }
  result.push(points[points.length - 1]);
  return result;
}

/** A mesma linha com um ponto a cada `gap` pixels, para medir distâncias até ela. */
export function densify(points: readonly Point[], gap = 14): Point[] {
  const result: Point[] = [];
  for (let index = 1; index < points.length; index++) {
    const [from, to] = [points[index - 1], points[index]];
    const count = Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / gap);
    for (let step = 0; step < count; step++) {
      result.push([from[0] + ((to[0] - from[0]) * step) / count, from[1] + ((to[1] - from[1]) * step) / count]);
    }
  }
  return result;
}

export function isNear(points: readonly Point[], x: number, y: number, distance: number): boolean {
  return points.some((point) => Math.abs(point[0] - x) < distance && Math.abs(point[1] - y) < distance);
}

/** Uma mancha arredondada e irregular: lago, morro, parque. */
export function blob(seed: number, x: number, y: number, radiusX: number, radiusY: number, wobble: number): Point[] {
  const random = seededRandom(seed);
  const [phaseA, phaseB] = [random() * 6, random() * 6];
  return Array.from({ length: 40 }, (_, index) => {
    const angle = (index / 40) * 2 * Math.PI;
    const scale = 1 + wobble * (Math.sin(3 * angle + phaseA) * 0.6 + Math.sin(5 * angle + phaseB) * 0.4);
    return [x + radiusX * scale * Math.cos(angle), y + radiusY * scale * Math.sin(angle)];
  });
}

/** Amostra uma função de `from` a `to`. */
export function sample(at: (value: number) => Point, from: number, to: number, step: number): Point[] {
  const result: Point[] = [];
  for (let value = from; value <= to; value += step) result.push(at(value));
  return result;
}

/** O casco de um barco visto de cima. */
export function boat(x: number, y: number, size: number, angle: number): string {
  const hull: Point[] = [
    [-1, -0.36],
    [0.45, -0.36],
    [1, 0],
    [0.45, 0.36],
    [-1, 0.36],
  ];
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  return polygon(hull.map(([px, py]) => [x + (px * cos - py * sin) * size, y + (px * sin + py * cos) * size]));
}

/** Pontos espalhados com a mesma densidade por todo o terreno, em ladrilhos (ver `randomAt`). */
export function scatter(
  bounds: Bounds,
  seed: number,
  perTile: number,
  accept: (x: number, y: number) => boolean
): { x: number; y: number; random: Random }[] {
  const TILE = 200;
  const result: { x: number; y: number; random: Random }[] = [];
  for (let row = Math.floor(bounds.minY / TILE); row <= Math.floor(bounds.maxY / TILE); row++) {
    for (let column = Math.floor(bounds.minX / TILE); column <= Math.floor(bounds.maxX / TILE); column++) {
      const random = randomAt(seed, column, row);
      for (let index = 0; index < perTile; index++) {
        const x = (column + random()) * TILE;
        const y = (row + random()) * TILE;
        if (accept(x, y)) result.push({ x, y, random });
      }
    }
  }
  return result;
}

/** O desenho-base mede 1384 × 860: fora dele, os morros e lagos se repetem deslocados até cobrir o terreno. */
export function repeatOffsets(bounds: Bounds): Point[] {
  const [width, height, margin] = [1400, 880, 340];
  const result: Point[] = [];
  for (let row = Math.floor((bounds.minY - margin) / height); row <= Math.ceil(bounds.maxY / height); row++) {
    for (let column = Math.floor((bounds.minX - margin) / width); column <= Math.ceil(bounds.maxX / width); column++) {
      result.push([column * width, row * height]);
    }
  }
  return result;
}
