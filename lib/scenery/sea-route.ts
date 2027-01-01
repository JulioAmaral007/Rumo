/** O caminho do barco: do porto até a ilha, contornando as outras. */
import { densify, smoothCurve, type Point, type Rect } from "./geometry";

export interface Obstacle {
  x: number;
  y: number;
  radius: number;
}

interface RouteInput {
  from: Point;
  /** O centro da ilha de destino. */
  to: Point;
  bounds: Rect;
  /** A terra das outras ilhas: por cima dela o barco nunca passa. */
  obstacles: readonly Obstacle[];
  /** A que distância da terra o barco prefere passar; num canal estreito, passa mais perto. */
  clearance: number;
}

/** O tamanho da malha em que o caminho é procurado, em pixels. */
const CELL = 12;
/** Quanto mais caro é navegar colado à terra do que em mar aberto. */
const SHORE_COST = 5;

const NEIGHBORS: readonly Point[] = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

const isBlocked = (obstacles: readonly Obstacle[], x: number, y: number) =>
  obstacles.some((item) => Math.hypot(item.x - x, item.y - y) < item.radius);

/** O custo extra de um ponto: nenhum longe da terra, subindo até a beira. */
function getShoreCost(obstacles: readonly Obstacle[], clearance: number, x: number, y: number): number {
  const distance = Math.min(...obstacles.map((item) => Math.hypot(item.x - x, item.y - y) - item.radius), clearance);
  return SHORE_COST * (1 - distance / clearance) ** 2;
}

const widen = (obstacles: readonly Obstacle[], by: number) => obstacles.map((item) => ({ ...item, radius: item.radius + by }));

function isClear(from: Point, to: Point, obstacles: readonly Obstacle[]): boolean {
  return densify([from, to], 8).every(([x, y]) => !isBlocked(obstacles, x, y));
}

/** Busca A* numa malha pequena (umas poucas mil células); `null` quando não há passagem. */
function search({ from, to, bounds, obstacles, clearance }: RouteInput): Point[] | null {
  const columns = Math.max(Math.ceil(bounds.width / CELL), 1);
  const rows = Math.max(Math.ceil(bounds.height / CELL), 1);
  const cellOf = ([x, y]: Point) => {
    const column = Math.min(Math.max(Math.floor((x - bounds.x) / CELL), 0), columns - 1);
    const row = Math.min(Math.max(Math.floor((y - bounds.y) / CELL), 0), rows - 1);
    return row * columns + column;
  };
  const centerOf = (cell: number): Point => [
    bounds.x + ((cell % columns) + 0.5) * CELL,
    bounds.y + (Math.floor(cell / columns) + 0.5) * CELL,
  ];
  const start = cellOf(from);
  const goal = cellOf(to);
  const cost = new Map<number, number>([[start, 0]]);
  const previous = new Map<number, number>();
  const open = new Set([start]);

  while (open.size > 0) {
    let current = -1;
    let lowest = Number.POSITIVE_INFINITY;
    for (const cell of open) {
      const [x, y] = centerOf(cell);
      const estimate = (cost.get(cell) ?? 0) + Math.hypot(to[0] - x, to[1] - y) / CELL;
      if (estimate < lowest) {
        lowest = estimate;
        current = cell;
      }
    }
    if (current === goal) {
      const path: Point[] = [];
      for (let cell: number | undefined = goal; cell !== undefined; cell = previous.get(cell)) path.unshift(centerOf(cell));
      return [from, ...path.slice(1, -1), to];
    }
    open.delete(current);
    const column = current % columns;
    const row = Math.floor(current / columns);
    for (const [dx, dy] of NEIGHBORS) {
      const nextColumn = column + dx;
      const nextRow = row + dy;
      if (nextColumn < 0 || nextRow < 0 || nextColumn >= columns || nextRow >= rows) continue;
      const next = nextRow * columns + nextColumn;
      const [x, y] = centerOf(next);
      if (next !== goal && isBlocked(obstacles, x, y)) continue;
      const total = (cost.get(current) ?? 0) + Math.hypot(dx, dy) * (1 + getShoreCost(obstacles, clearance, x, y));
      if (total < (cost.get(next) ?? Number.POSITIVE_INFINITY)) {
        cost.set(next, total);
        previous.set(next, current);
        open.add(next);
      }
    }
  }
  return null;
}

/** Tira os pontos de que o caminho não precisa para desviar das ilhas. */
function simplify(path: readonly Point[], obstacles: readonly Obstacle[]): Point[] {
  const kept: Point[] = [path[0]];
  let index = 0;
  while (index < path.length - 1) {
    let next = path.length - 1;
    while (next > index + 1 && !isClear(path[index], path[next], obstacles)) next--;
    kept.push(path[next]);
    index = next;
  }
  return kept;
}

/** Uma reta vira um arco leve: rota de barco, não régua. */
function bend([from, to]: readonly Point[]): Point[] {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  return [from, [from[0] + dx * 0.5 - dy * 0.1, from[1] + dy * 0.5 + dx * 0.1], to];
}

export function findRoute(input: RouteInput): Point[] {
  // Quem cobre o porto ou o destino não pode fechar o caminho.
  const obstacles = input.obstacles.filter(
    (item) =>
      Math.hypot(item.x - input.from[0], item.y - input.from[1]) > item.radius &&
      Math.hypot(item.x - input.to[0], item.y - input.to[1]) > item.radius
  );
  const path = search({ ...input, obstacles }) ?? [input.from, input.to];
  // Endireitar o caminho não pode colá-lo de volta na terra.
  const wide = widen(obstacles, input.clearance * 0.7);
  const simple = simplify(path, wide);
  if (simple.length > 2) return densify(smoothCurve(simple), 6);
  const curved = bend(simple);
  const isCurveClear = isClear(curved[0], curved[1], wide) && isClear(curved[1], curved[2], wide);
  return densify(smoothCurve(isCurveClear ? curved : simple), 6);
}
