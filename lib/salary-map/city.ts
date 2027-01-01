import { circle, line, polygon, randomAt, roundCorners, type Bounds, type Point, type Random } from "./geometry";
import type { ColorPair } from "./palettes";
import type { Sheet } from "./sheet";

/** O que há em uma quadra: prédios, parque, pátio de contêineres ou lavoura (o número é a cor dela). */
export type BlockKind = "buildings" | "park" | "yard" | 0 | 1 | 2 | 3 | 4;

export interface CityPlan {
  seed: number;
  /** Inclinação das ruas, em graus. */
  angle: number;
  blockWidth: number;
  blockHeight: number;
  origin: Point;
  roadWidth?: number;
  /** Quantas vezes cada quadra é repartida em prédios (sorteado). */
  splits: readonly number[];
  heights: readonly number[];
  /** Prédios altos: cada fileira é pintada por cima da de trás. */
  isTall?: boolean;
  treesPerPark?: number;
  hasFlowers?: boolean;
  /** `null` = nada ali (água). */
  kindOf: (block: { u: number; v: number; center: Point; corners: readonly Point[]; random: Random }) => BlockKind | null;
  /** Onde não nascem árvores (dentro da água). */
  isBare?: (x: number, y: number) => boolean;
}

export interface CityColors {
  block: ColorPair;
  roof: ColorPair;
  sideA: ColorPair;
  sideB: ColorPair;
  park: ColorPair;
  tree: ColorPair;
}

interface CityExtras {
  crops?: readonly ColorPair[];
  furrow?: ColorPair;
  flowers?: readonly ColorPair[];
  containers?: readonly ColorPair[];
}

export type Grid = (u: number, v: number) => Point;

/** Da esquina (u, v) da malha de ruas para o ponto do mapa. */
export function createGrid({ angle, blockWidth, blockHeight, origin }: CityPlan): Grid {
  const [cos, sin] = [Math.cos((angle * Math.PI) / 180), Math.sin((angle * Math.PI) / 180)];
  return (u, v) => {
    const [x, y] = [u * blockWidth, v * blockHeight];
    return [origin[0] + x * cos - y * sin, origin[1] + x * sin + y * cos];
  };
}

/** O caminho pelas ruas: de esquina em esquina, com as curvas arredondadas. */
export function streetRoute(plan: CityPlan, corners: readonly Point[]): Point[] {
  const grid = createGrid(plan);
  return roundCorners(corners.map(([u, v]) => grid(u, v)), 26);
}

export interface GridRange {
  minU: number;
  maxU: number;
  minV: number;
  maxV: number;
}

/** As quadras que tocam o terreno à mostra. */
export function getGridRange({ angle, blockWidth, blockHeight, origin }: CityPlan, bounds: Bounds): GridRange {
  const [cos, sin] = [Math.cos((angle * Math.PI) / 180), Math.sin((angle * Math.PI) / 180)];
  const corners = [bounds.minX, bounds.maxX].flatMap((x) =>
    [bounds.minY, bounds.maxY].map((y) => {
      const [dx, dy] = [x - origin[0], y - origin[1]];
      return { u: (dx * cos + dy * sin) / blockWidth, v: (-dx * sin + dy * cos) / blockHeight };
    })
  );
  return {
    minU: Math.floor(Math.min(...corners.map(({ u }) => u))) - 1,
    maxU: Math.ceil(Math.max(...corners.map(({ u }) => u))) + 1,
    minV: Math.floor(Math.min(...corners.map(({ v }) => v))) - 1,
    maxV: Math.ceil(Math.max(...corners.map(({ v }) => v))) + 1,
  };
}

type Lot = readonly [left: number, top: number, right: number, bottom: number];

const pick = <T>(options: readonly T[], random: Random): T => options[Math.floor(random() * options.length)];

/** Reparte um terreno em prédios, sempre pelo lado maior. */
function splitLot(lot: Lot, times: number, plan: CityPlan, random: Random): Lot[] {
  if (times === 0) return [lot];
  const [left, top, right, bottom] = lot;
  const gap = 0.022;
  const share = 0.36 + random() * 0.28;
  if ((right - left) * plan.blockWidth > (bottom - top) * plan.blockHeight) {
    const middle = left + (right - left) * share;
    return [
      ...splitLot([left, top, middle - gap, bottom], times - 1, plan, random),
      ...splitLot([middle + gap, top, right, bottom], times - 1, plan, random),
    ];
  }
  const middle = top + (bottom - top) * share;
  return [
    ...splitLot([left, top, right, middle - gap], times - 1, plan, random),
    ...splitLot([left, middle + gap, right, bottom], times - 1, plan, random),
  ];
}

/** Os caminhos de cada cor da cidade; os prédios vêm por fileira, da de trás para a da frente. */
interface City {
  parks: string;
  blocks: string;
  crops: string[];
  furrows: string;
  trees: string;
  flowers: string[];
  containers: string[];
  rows: { sideA: string; sideB: string; roof: string }[];
}

const CULL_MARGIN = 130;

export function buildCity(plan: CityPlan, bounds: Bounds): City {
  const grid = createGrid(plan);
  const range = getGridRange(plan, bounds);
  const [roadU, roadV] = [(plan.roadWidth ?? 13) / plan.blockWidth, (plan.roadWidth ?? 13) / plan.blockHeight];
  const quad = ([left, top, right, bottom]: Lot): Point[] => [
    grid(left, top),
    grid(right, top),
    grid(right, bottom),
    grid(left, bottom),
  ];
  const city: City = {
    parks: "",
    blocks: "",
    crops: ["", "", "", "", ""],
    furrows: "",
    trees: "",
    flowers: ["", "", ""],
    containers: ["", "", ""],
    rows: [],
  };

  for (let v = range.minV; v <= range.maxV; v++) {
    const row = { sideA: "", sideB: "", roof: "" };
    const raise = (base: Point[], height: number) => {
      const top = base.map(([x, y]): Point => [x, y - height]);
      row.roof += polygon(top);
      row.sideA += polygon([top[3], top[2], base[2], base[3]]);
      row.sideB += plan.angle <= 0 ? polygon([top[0], top[3], base[3], base[0]]) : polygon([top[2], top[1], base[1], base[2]]);
    };

    for (let u = range.minU; u <= range.maxU; u++) {
      const center = grid(u + 0.5, v + 0.5);
      if (
        center[0] < bounds.minX - CULL_MARGIN ||
        center[0] > bounds.maxX + CULL_MARGIN ||
        center[1] < bounds.minY - CULL_MARGIN ||
        center[1] > bounds.maxY + CULL_MARGIN
      ) {
        continue;
      }
      const random = randomAt(plan.seed, u, v);
      const kind = plan.kindOf({ u, v, center, corners: quad([u, v, u + 1, v + 1]), random });
      if (kind === null) continue;
      const lot: Lot = [u + roadU, v + roadV, u + 1 - roadU, v + 1 - roadV];
      const ground = polygon(quad(lot));

      if (kind === "park") {
        city.parks += ground;
        for (let index = 0; index < (plan.treesPerPark ?? 7); index++) {
          const [x, y] = grid(u + 0.17 + random() * 0.66, v + 0.19 + random() * 0.62);
          if (plan.isBare?.(x, y)) continue;
          if (plan.hasFlowers && random() < 0.75) city.flowers[Math.floor(random() * 3)] += circle(x, y, 3 + random() * 2.5);
          else city.trees += circle(x, y, 5 + random() * 5);
        }
      } else if (kind === "yard") {
        city.blocks += ground;
        for (let column = 0; column < 4; column++) {
          for (let line = 0; line < 5; line++) {
            if (random() >= 0.82) continue;
            const [left, top] = [u + roadU + 0.06 + column * 0.2, v + roadV + 0.07 + line * 0.148];
            city.containers[Math.floor(random() * 3)] += polygon(quad([left, top, left + 0.17, top + 0.1]));
          }
        }
      } else if (kind === "buildings") {
        city.blocks += ground;
        const building: Lot = [lot[0] + 0.05, lot[1] + 0.07, lot[2] - 0.05, lot[3] - 0.05];
        for (const part of splitLot(building, pick(plan.splits, random), plan, random)) {
          raise(quad(part), pick(plan.heights, random));
        }
      } else {
        city.crops[kind] += ground;
        for (let index = 1; index < 9; index++) {
          const share = index / 9;
          city.furrows +=
            kind % 2 === 1
              ? line([grid(lot[0] + share * (lot[2] - lot[0]), lot[1]), grid(lot[0] + share * (lot[2] - lot[0]), lot[3])])
              : line([grid(lot[0], lot[1] + share * (lot[3] - lot[1])), grid(lot[2], lot[1] + share * (lot[3] - lot[1]))]);
        }
        // Uma casa em algumas lavouras.
        if (random() < 0.3) raise(quad([u + 0.62, v + 0.3, u + 0.82, v + 0.52]), 11);
      }
    }
    city.rows.push(row);
  }
  return city;
}

/** O contorno da cor da quadra arredonda as esquinas. */
const CORNER = 8;

export function paintParks(sheet: Sheet, city: City, { park }: CityColors): void {
  sheet.add(city.parks, { fill: park, stroke: park, width: CORNER });
}

export function paintCity(sheet: Sheet, city: City, plan: CityPlan, colors: CityColors, extras: CityExtras = {}): void {
  sheet.add(city.blocks, { fill: colors.block, stroke: colors.block, width: CORNER });
  extras.crops?.forEach((color, index) => sheet.add(city.crops[index], { fill: color, stroke: color, width: CORNER }));
  if (extras.furrow) sheet.add(city.furrows, { stroke: extras.furrow, width: 2.5 });

  const rows = plan.isTall
    ? city.rows
    : [
        {
          sideA: city.rows.map((row) => row.sideA).join(""),
          sideB: city.rows.map((row) => row.sideB).join(""),
          roof: city.rows.map((row) => row.roof).join(""),
        },
      ];
  for (const row of rows) {
    sheet.add(row.sideB, { fill: colors.sideB });
    sheet.add(row.sideA, { fill: colors.sideA });
    sheet.add(row.roof, { fill: colors.roof });
  }

  sheet.add(city.trees, { fill: colors.tree });
  extras.flowers?.forEach((color, index) => sheet.add(city.flowers[index], { fill: color }));
  extras.containers?.forEach((color, index) => sheet.add(city.containers[index], { fill: color }));
}
