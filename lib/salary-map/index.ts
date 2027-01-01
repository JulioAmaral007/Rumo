import { CITY_MAPS } from "./city-maps";
import { line, type Bounds, type Point } from "./geometry";
import type { ColorPair } from "./palettes";
import { createSheet, type MapDefinition, type MapLayer } from "./sheet";
import { village } from "./village-map";
import { WATER_MAPS } from "./water-maps";
import { WILD_MAPS } from "./wild-maps";

/**
 * Um mapa por mês do ano, de janeiro a dezembro, sem repetir, seguindo as estações do Brasil (pedido do dono). A ordem
 * vale no painel, nas telas de entrada e na landing page.
 */
const BUILDERS: readonly (() => MapDefinition)[] = [
  // Verão: praia e lagoa.
  WATER_MAPS.beach,
  WATER_MAPS.lake,
  // Outono: as águas de março, o porto e a colheita.
  WATER_MAPS.canals,
  WATER_MAPS.harbor,
  CITY_MAPS.fields,
  // Inverno: a festa junina, a neve e a serra.
  village,
  WILD_MAPS.mountains,
  WILD_MAPS.hills,
  // Primavera: as flores, a beira do rio e a cidade no fim do ano.
  CITY_MAPS.gardens,
  WATER_MAPS.riverCity,
  CITY_MAPS.metropolis,
  // O verão chega em dezembro.
  WILD_MAPS.dunes,
];

export interface SalaryMap {
  name: string;
  ground: ColorPair;
  route: readonly Point[];
  /** A rota como caminho de SVG e o comprimento dela, em pixels do mapa. */
  routePath: string;
  routeLength: number;
  /** O retângulo em volta da rota. */
  routeBounds: Bounds;
}

interface CachedMap {
  definition: MapDefinition;
  map: SalaryMap;
}

const maps = new Map<number, CachedMap>();

function readMap(monthIndex: number): CachedMap {
  const cached = maps.get(monthIndex);
  if (cached) return cached;
  const definition = BUILDERS[monthIndex]();
  const { name, ground, route } = definition;
  const routeLength = route.reduce(
    (length, point, index) => (index === 0 ? 0 : length + Math.hypot(point[0] - route[index - 1][0], point[1] - route[index - 1][1])),
    0
  );
  const [xs, ys] = [route.map(([x]) => x), route.map(([, y]) => y)];
  const routeBounds = { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
  const entry = { definition, map: { name, ground, route, routePath: line(route), routeLength, routeBounds } };
  maps.set(monthIndex, entry);
  return entry;
}

/** O mapa de um mês do ano (0 = janeiro). */
export function getSalaryMap(monthIndex: number): SalaryMap {
  return readMap(monthIndex).map;
}

/** A paisagem de um mapa no pedaço pedido; `overlay` é o que passa por cima da rota. */
export function drawSalaryMap(monthIndex: number, bounds: Bounds): { layers: MapLayer[]; overlay: MapLayer[] } {
  const { definition } = readMap(monthIndex);
  const [sheet, overlay] = [createSheet(), createSheet()];
  definition.draw(sheet, bounds);
  definition.drawOverlay?.(overlay);
  return { layers: sheet.layers, overlay: overlay.layers };
}

export interface RoutePosition {
  x: number;
  y: number;
  /** Para onde a rota segue ali, em graus, com 0 para cima. */
  angle: number;
}

/** Onde se está na rota depois de andar `distance` pixels. */
export function getRoutePosition({ route }: Pick<SalaryMap, "route">, distance: number): RoutePosition {
  let left = Math.max(0, distance);
  let last: RoutePosition = { x: route[0][0], y: route[0][1], angle: 0 };
  for (let index = 1; index < route.length; index++) {
    const [from, to] = [route[index - 1], route[index]];
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    if (length === 0) continue;
    const share = Math.min(1, left / length);
    last = {
      x: from[0] + (to[0] - from[0]) * share,
      y: from[1] + (to[1] - from[1]) * share,
      angle: (Math.atan2(to[1] - from[1], to[0] - from[0]) * 180) / Math.PI + 90,
    };
    if (left <= length) return last;
    left -= length;
  }
  return last;
}
