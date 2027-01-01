/** O desenho da cidade atrás das ruas da casa: quadras, prédios, praças e os lugares do mês. Sempre a mesma cidade. */
import {
  BLOCK_RATIO,
  circlePath,
  distance,
  gridPoint,
  gridRange,
  lift,
  offsetFrom,
  polygonPath,
  rectAt,
  STREET_U,
  STREET_V,
  type Point,
  type Rect,
} from "./geometry";

/** As cores do mapa: cada uma é o token `--map-<nome>` de `globals.css`. */
export type MapColor =
  | "block"
  | "roof"
  | "roof-1"
  | "roof-2"
  | "roof-3"
  | "wall"
  | "wall-side"
  | "park"
  | "tree"
  | "lot"
  | "garden"
  | "facade"
  | "facade-side"
  | "home"
  | "home-side"
  | "market"
  | "fuel"
  | "meat"
  | "installment"
  | "glass"
  | "car-1"
  | "car-2"
  | "car-3"
  | "car-4";

export interface MapLayer {
  path: string;
  color: MapColor;
  /** Contorno da mesma cor (ou de `outline`), que arredonda os cantos. */
  stroke?: number;
  outline?: MapColor;
}

/** Os lotes dos lugares do mês, no centro da quadra, e o quarteirão da casa. */
const PLACES = {
  market: gridPoint(3.5, 1.5),
  fuel: gridPoint(7.5, 4.5),
  meat: gridPoint(7.5, 1.5),
  installment: gridPoint(8.5, 3.5),
  home: gridPoint(5.5, 2.5),
} as const;
const PLACE_BLOCKS = new Set(["3,1", "7,4", "7,1", "8,3", "5,2"]);
const PARKS = new Set(["6,3", "2,4", "9,0", "4,4", "10,2", "1,1", "8,6"]);
/** Longe do centro as praças são sorteadas. */
const PARK_CHANCE = 0.07;
const TREES_PER_PARK = 12;
/** As árvores não crescem em cima dos lugares. */
const PLACE_CLEARING = 70;

const HEIGHTS = [5, 6, 8, 10] as const;
/** Quantas vezes uma quadra é cortada em prédios. */
const SPLITS = [2, 3, 3, 3] as const;
const GAP = 0.026;
const TILED_CHANCE = 0.62;
/** Sobra em volta da área, para um prédio não aparecer pela metade na borda. */
const MARGIN_BLOCKS = 1;

type Random = () => number;
type Lot = readonly [fromU: number, fromV: number, toU: number, toV: number];

/** Números "sorteados" sempre iguais para a mesma quadra: a cidade não muda quando a janela muda de tamanho. */
function createRandom(u: number, v: number): Random {
  let state = (Math.imul(u + 101, 73856093) ^ Math.imul(v + 57, 19349663)) | 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(random: Random, options: readonly T[]): T {
  return options[Math.floor(random() * options.length)];
}

function quad([fromU, fromV, toU, toV]: Lot): Point[] {
  return [gridPoint(fromU, fromV), gridPoint(toU, fromV), gridPoint(toU, toV), gridPoint(fromU, toV)];
}

/** Corta o lote ao meio, no lado maior, até acabar as divisões. */
function splitLot(lot: Lot, times: number, random: Random): Lot[] {
  if (times === 0) return [lot];
  const [fromU, fromV, toU, toV] = lot;
  const share = 0.36 + random() * 0.28;
  if ((toU - fromU) * BLOCK_RATIO > toV - fromV) {
    const middle = fromU + (toU - fromU) * share;
    return [
      ...splitLot([fromU, fromV, middle - GAP, toV], times - 1, random),
      ...splitLot([middle + GAP, fromV, toU, toV], times - 1, random),
    ];
  }
  const middle = fromV + (toV - fromV) * share;
  return [
    ...splitLot([fromU, fromV, toU, middle - GAP], times - 1, random),
    ...splitLot([fromU, middle + GAP, toU, toV], times - 1, random),
  ];
}

/** As quadras de uma área, com cada cor junta em um caminho só: são centenas de prédios em poucos elementos. */
function drawBlocks(area: Rect): MapLayer[] {
  const paths = { park: "", block: "", side: "", wall: "", roof: "", "roof-1": "", "roof-2": "", "roof-3": "", tree: "" };
  const places = Object.values(PLACES);
  const range = gridRange(area);

  function addPark(u: number, v: number, random: Random) {
    paths.park += polygonPath(quad([u + STREET_U, v + STREET_V, u + 1 - STREET_U, v + 1 - STREET_V]));
    for (let index = 0; index < TREES_PER_PARK; index++) {
      const tree = gridPoint(u + 0.17 + random() * 0.66, v + 0.19 + random() * 0.62);
      const radius = 5 + random() * 5;
      if (places.every((place) => distance(place, tree) >= PLACE_CLEARING)) paths.tree += circlePath(tree[0], tree[1], radius);
    }
  }

  function addBuilding(lot: Lot, random: Random) {
    const base = quad(lot);
    const top = lift(base, pick(random, HEIGHTS));
    if (random() < TILED_CHANCE) paths[pick(random, ["roof-1", "roof-2", "roof-3"] as const)] += polygonPath(top);
    else paths.roof += polygonPath(top);
    paths.wall += polygonPath([top[3], top[2], base[2], base[3]]);
    paths.side += polygonPath([top[0], top[3], base[3], base[0]]);
  }

  for (let v = range.fromV - MARGIN_BLOCKS; v <= range.toV + MARGIN_BLOCKS; v++) {
    for (let u = range.fromU - MARGIN_BLOCKS; u <= range.toU + MARGIN_BLOCKS; u++) {
      const key = `${u},${v}`;
      const random = createRandom(u, v);
      const isCenter = u >= 1 && u <= 10 && v >= 0 && v <= 6;
      if (PLACE_BLOCKS.has(key) || PARKS.has(key) || (!isCenter && random() < PARK_CHANCE)) {
        addPark(u, v, random);
        continue;
      }
      paths.block += polygonPath(quad([u + STREET_U, v + STREET_V, u + 1 - STREET_U, v + 1 - STREET_V]));
      const inner: Lot = [u + STREET_U + 0.05, v + STREET_V + 0.07, u + 0.95 - STREET_U, v + 0.95 - STREET_V];
      for (const lot of splitLot(inner, pick(random, SPLITS), random)) addBuilding(lot, random);
    }
  }

  return [
    { path: paths.park, color: "park", stroke: 8 },
    { path: paths.block, color: "block", stroke: 8 },
    { path: paths.side, color: "wall-side" },
    { path: paths.wall, color: "wall" },
    { path: paths.roof, color: "roof" },
    { path: paths["roof-1"], color: "roof-1" },
    { path: paths["roof-2"], color: "roof-2" },
    { path: paths["roof-3"], color: "roof-3" },
    { path: paths.tree, color: "tree" },
  ];
}

/** Um volume simples: as paredes que se veem e o telhado. */
function box(base: Point[], height: number, roof: MapColor, wall: MapColor = "facade-side"): MapLayer[] {
  const top = lift(base, height);
  const walls = base
    .map((point, index) => {
      const next = (index + 1) % base.length;
      return base[next][0] < point[0] - 0.01 ? polygonPath([top[index], top[next], base[next], point]) : "";
    })
    .join("");
  return [
    { path: walls, color: wall },
    { path: polygonPath(top), color: roof },
  ];
}

function car(place: Point, x: number, y: number, color: MapColor, isVertical = false): MapLayer[] {
  return isVertical
    ? [
        { path: polygonPath(rectAt(place, x, y, 9, 17)), color, stroke: 3 },
        { path: polygonPath(rectAt(place, x, y + 1, 7, 7)), color: "glass" },
      ]
    : [
        { path: polygonPath(rectAt(place, x, y, 17, 9)), color, stroke: 3 },
        { path: polygonPath(rectAt(place, x - 1, y, 7, 7)), color: "glass" },
      ];
}

/** O toldo listrado de uma loja. */
function awning(place: Point, height: number, from: number, step: number, count: number, y: number, size: readonly [number, number]): string {
  const base: Point = [place[0], place[1] - height];
  return Array.from({ length: count }, (_, index) => polygonPath(rectAt(base, from + index * step, y, size[0], size[1]))).join("");
}

function raised(place: Point, height: number, x: number, y: number, width: number, depth: number): string {
  return polygonPath(rectAt([place[0], place[1] - height], x, y, width, depth));
}

/** Mercado, posto, açougue, a loja das parcelas e a casa. */
function drawPlaces(): MapLayer[] {
  const { market, fuel, meat, installment, home } = PLACES;
  const lots: MapLayer[] = [market, fuel, meat, installment].map((place) => ({
    path: polygonPath(rectAt(place, 0, 0, 104, 76)),
    color: "lot",
    stroke: 8,
  }));

  return [
    ...lots,
    { path: polygonPath(rectAt(home, 0, 0, 104, 76)), color: "garden", stroke: 8 },

    ...box(rectAt(market, -12, -8, 72, 50), 16, "facade"),
    { path: awning(market, 16, -43, 12.4, 6, 13, [6.4, 9]), color: "market" },
    { path: raised(market, 16, -12, -13, 38, 16), color: "market" },
    ...car(market, 40, -24, "car-1"),
    ...car(market, 40, -8, "car-3"),
    ...car(market, 40, 24, "car-2"),

    { path: polygonPath(rectAt(fuel, 0, 6, 92, 44)), color: "block", stroke: 6 },
    ...box(rectAt(fuel, -34, -24, 30, 22), 11, "facade"),
    ...[-16, 6, 28].flatMap((x) => box(rectAt(fuel, x, 14, 6, 9), 6, "fuel")),
    ...car(fuel, 6, 34, "car-2"),
    { path: raised(fuel, 26, 10, 6, 74, 30), color: "fuel", outline: "facade", stroke: 4 },
    { path: raised(fuel, 26, 10, 6, 44, 12), color: "facade" },

    ...box(rectAt(meat, -16, 0, 52, 44), 15, "facade"),
    { path: awning(meat, 13, -36, 13, 4, 18, [7, 10]), color: "meat" },
    { path: raised(meat, 15, -16, -8, 24, 14), color: "meat" },
    ...box(rectAt(meat, 32, -10, 26, 30), 9, "roof"),
    ...car(meat, 32, 26, "car-4"),

    ...box(rectAt(installment, 0, -4, 84, 46), 26, "facade"),
    { path: raised(installment, 26, 0, -4, 70, 32), color: "installment" },
    { path: raised(installment, 26, 0, -4, 46, 14), color: "facade" },
    ...car(installment, -30, 32, "car-3"),
    ...car(installment, 6, 32, "car-1"),

    ...box(rectAt(home, 0, -2, 72, 46), 14, "home", "facade"),
    { path: raised(home, 19, 0, -14, 78, 26), color: "home" },
    { path: raised(home, 19, 0, 11, 78, 25), color: "home-side" },
    ...box(rectAt([home[0], home[1] - 22], 22, -14, 9, 9), 9, "facade"),
    {
      path: [
        [-44, 24],
        [-46, 6],
        [46, -28],
        [47, 20],
        [38, 32],
      ]
        .map(([x, y]) => offsetFrom(home, x, y))
        .map(([x, y]) => circlePath(x, y, 7.5))
        .join(""),
      color: "tree",
    },
    { path: polygonPath(rectAt(home, 0, 32, 10, 18)), color: "lot" },
  ];
}

/** Carros nas ruas: `true` é numa rua que sobe. */
const STREET_CARS: readonly (readonly [u: number, v: number, isVertical: boolean])[] = [
  [4.6, 3, false],
  [2.3, 3, false],
  [8, 2.4, true],
  [6, 5.7, true],
  [9.2, 5, false],
  [5, 0.4, true],
  [3, 4.6, true],
  [10, 1.6, true],
];
const CAR_COLORS = ["car-1", "car-2", "car-3", "car-4"] as const;

/** Todas as camadas da cidade para uma área do mapa, de baixo para cima. */
export function buildCity(area: Rect): MapLayer[] {
  const cars = STREET_CARS.flatMap(([u, v, isVertical], index) =>
    car(gridPoint(u, v), isVertical ? -3 : 0, isVertical ? 0 : -3, CAR_COLORS[index % CAR_COLORS.length], isVertical)
  );
  return [...drawBlocks(area), ...drawPlaces(), ...cars].filter((layer) => layer.path !== "");
}
