/** O que cobre o resto do mapa, do tamanho da janela: manchas de grama e árvores, em volta do que `scenes.ts` desenha. */
import { Sheet, type ParkLayer } from "./drawing";
import { createBlob, createRandom, densify, isNear, toCircle, toShape, type Bounds } from "./geometry";
import type { Park } from "./scenes";

/** Uma tentativa de árvore por quadrado deste lado: a mesma densidade do desenho original. */
const TREE_CELL = 33;
/** Uma mancha de grama por quadrado deste lado, só fora do quadro do desenho (lá elas já existem). */
const HILL_CELL = 520;
const DRAWN: Bounds = { left: -150, top: -60, right: 1500, bottom: 860 };

const ROUTE_MARGIN = 32;
const PATH_MARGIN = 18;

type Spot = readonly [x: number, y: number, size: number];

/** A semente de um quadrado: cada um sorteia o seu, e mudar o tamanho da janela não muda as árvores de lugar. */
function seedOf(column: number, row: number): number {
  return Math.imul(column, 73856093) ^ Math.imul(row, 19349663);
}

function forEachCell(bounds: Bounds, size: number, visit: (column: number, row: number) => void): void {
  for (let row = Math.floor(bounds.top / size); row * size < bounds.bottom; row++) {
    for (let column = Math.floor(bounds.left / size); column * size < bounds.right; column++) visit(column, row);
  }
}

const isInside = ({ left, top, right, bottom }: Bounds, x: number, y: number) =>
  x > left && x < right && y > top && y < bottom;

/** As manchas de grama fora do quadro do desenho. Vão por baixo de tudo. */
export function drawOuterHills(bounds: Bounds): ParkLayer[] {
  const sheet = new Sheet();
  const [outer, inner]: [string[], string[]] = [[], []];
  forEachCell(bounds, HILL_CELL, (column, row) => {
    const random = createRandom(seedOf(column, row));
    const x = (column + 0.2 + random() * 0.6) * HILL_CELL;
    const y = (row + 0.2 + random() * 0.6) * HILL_CELL;
    if (isInside(DRAWN, x, y)) return;
    const [radiusX, radiusY] = [150 + random() * 90, 90 + random() * 60];
    const seed = seedOf(row, column);
    outer.push(toShape(createBlob(createRandom(seed), x, y, radiusX, radiusY, 0.12)));
    inner.push(toShape(createBlob(createRandom(seed), x, y, radiusX * 0.66, radiusY * 0.66, 0.12)));
  });
  sheet.fill(outer.join(""), "hill-1");
  sheet.fill(inner.join(""), "hill-2");
  return sheet.layers;
}

/** As árvores, longe do percurso, dos caminhos e das construções. `quiet` são as áreas sob textos da página. */
export function drawTrees(park: Park, bounds: Bounds, quiet: readonly Bounds[]): ParkLayer[] {
  const route = densify(park.route);
  const spots: Spot[] = [];
  const isSoft: boolean[] = [];

  forEachCell(bounds, TREE_CELL, (column, row) => {
    const random = createRandom(seedOf(column + 9001, row - 777));
    const x = (column + random()) * TREE_CELL;
    const y = (row + random()) * TREE_CELL;
    const chance = random();
    if (!grows(park, x, y, chance)) return;
    if (quiet.some((area) => isInside(area, x, y))) return;
    if (park.clearings.some(([cx, cy, rx, ry]) => Math.hypot((x - cx) / rx, (y - cy) / ry) < 1)) return;
    if (isNear(route, x, y, ROUTE_MARGIN) || isNear(park.paths, x, y, PATH_MARGIN)) return;
    spots.push([x, y, 7 + random() * (park.trees === "pine" ? 6 : 8)]);
    isSoft.push(random() < 0.5);
  });

  const sheet = new Sheet();
  if (park.trees === "pine") {
    const ordered = [...spots].sort((a, b) => a[1] - b[1]);
    sheet.fill(ordered.map(([x, y, r]) => toShape([[x - r, y], [x, y - r * 2.4], [x, y]])).join(""), "pine");
    sheet.fill(ordered.map(([x, y, r]) => toShape([[x, y], [x, y - r * 2.4], [x + r, y]])).join(""), "pine-shade");
    return sheet.layers;
  }
  const circles = (soft: boolean) =>
    spots.flatMap(([x, y, r], index) => (isSoft[index] === soft ? toCircle(x, y, r) : [])).join("");
  sheet.fill(circles(true), "tree-soft");
  sheet.fill(circles(false), "tree");
  return sheet.layers;
}

/** Se ali nasce árvore: em bosques, com clareiras entre eles; no morro, mais densas no pé que na encosta. */
function grows(park: Park, x: number, y: number, chance: number): boolean {
  if (park.trees === "pine") {
    const isOnHill = Math.hypot((x - 885) / 440, (y - 392) / 300) <= 0.98;
    return chance < (isOnHill ? 0.42 : 0.75);
  }
  return Math.sin(x / 150 + 1) + Math.cos(y / 120 + x / 300) > 0.1 && chance < 0.72;
}
