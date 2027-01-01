/** As peças que os cenários repetem: árvores, casas, prédios, barcos. As cores são os tokens `--scene-*`. */
import { circlePath, isInside, linePath, polygonPath, rotatedRect, type Point } from "./geometry";

/** O nome de um token de `app/scenery.css`, sem o prefixo. */
export type SceneColor =
  | "sea" | "shallow" | "shore" | "sand" | "land" | "land-deep" | "lake" | "wave"
  | "bush" | "pine" | "pine-deep" | "street" | "pier"
  | "roof" | "wall" | "house" | "glass-roof" | "glass-wall" | "mint-roof" | "mint-wall" | "coin" | "stone"
  | "gold" | "gold-mid" | "gold-deep" | "boat" | "sail"
  | "meadow" | "hill" | "hill-mid" | "hill-deep" | "crop-lime" | "crop-gold" | "crop-green" | "furrow"
  | "beach" | "foam" | "surf" | "ocean" | "parasol" | "trunk" | "palm" | "rock" | "rock-deep" | "snow";

export const sceneColor = (name: SceneColor) => `var(--scene-${name})`;

/** Uma camada do desenho: todas as formas de uma cor num caminho só, para o SVG ter poucos elementos. */
export interface SceneLayer {
  path: string;
  fill?: SceneColor;
  stroke?: SceneColor;
  strokeWidth?: number;
  opacity?: number;
}

export interface SceneSheet {
  layers: SceneLayer[];
  fill: (path: string, color: SceneColor, outline?: number) => void;
  line: (path: string, color: SceneColor, width: number, opacity?: number) => void;
}

export function createSheet(): SceneSheet {
  const layers: SceneLayer[] = [];
  return {
    layers,
    fill: (path, color, outline) => {
      if (path) layers.push(outline ? { path, fill: color, stroke: color, strokeWidth: outline } : { path, fill: color });
    },
    line: (path, color, width, opacity) => {
      if (path) layers.push({ path, stroke: color, strokeWidth: width, opacity });
    },
  };
}

export interface Spot {
  x: number;
  y: number;
  size: number;
}

const byDepth = <T extends { y: number }>(items: readonly T[]) => [...items].sort((a, b) => a.y - b.y);

export function drawPines(sheet: SceneSheet, spots: readonly Spot[]): void {
  let light = "";
  let dark = "";
  for (const { x, y, size } of byDepth(spots)) {
    light += polygonPath([[x - size, y], [x, y - size * 2.4], [x, y]]);
    dark += polygonPath([[x, y], [x, y - size * 2.4], [x + size, y]]);
  }
  sheet.fill(light, "pine");
  sheet.fill(dark, "pine-deep");
}

export function drawHouses(sheet: SceneSheet, spots: readonly Point[]): void {
  let walls = "";
  let roofs = "";
  let doors = "";
  for (const [x, y] of spots) {
    walls += polygonPath([[x - 13, y - 8], [x + 13, y - 8], [x + 13, y + 6], [x - 13, y + 6]]);
    roofs += polygonPath([[x - 17, y - 8], [x, y - 24], [x + 17, y - 8]]);
    doors += polygonPath([[x - 3, y - 3], [x + 4, y - 3], [x + 4, y + 6], [x - 3, y + 6]]);
  }
  sheet.fill(walls, "roof");
  sheet.fill(roofs, "house");
  sheet.fill(doors, "wall");
}

export interface BuildingStyle {
  roof: SceneColor;
  wall: SceneColor;
}

/** Um bloco em pé: o topo e as paredes que se veem de frente. */
export function drawBlock(sheet: SceneSheet, base: readonly Point[], height: number, style: BuildingStyle): void {
  const top = base.map<Point>(([x, y]) => [x, y - height]);
  let walls = "";
  base.forEach((corner, index) => {
    const nextIndex = (index + 1) % base.length;
    const next = base[nextIndex];
    if (next[0] < corner[0] - 0.01) walls += polygonPath([top[index], top[nextIndex], next, corner]);
  });
  sheet.fill(walls, style.wall);
  sheet.fill(polygonPath(top), style.roof);
}

interface CityInput {
  area: readonly Point[];
  x: number;
  y: number;
  /** A distância entre os prédios. */
  step: number;
  heights: readonly number[];
  angle: number;
  random: () => number;
  style: BuildingStyle;
}

/** Prédios em grade, só os que cabem inteiros no terreno. Num terreno pequeno demais, um só. */
export function drawCity(sheet: SceneSheet, { area, x, y, step, heights, angle, random, style }: CityInput): void {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const lots: Point[][] = [];
  for (let row = -12; row <= 12; row++) {
    for (let column = -12; column <= 12; column++) {
      const u = row * step;
      const v = column * step;
      const lot = rotatedRect(x + u * cos - v * sin, y + u * sin + v * cos, step * 0.76, step * 0.76, angle);
      if (lot.every(([px, py]) => isInside(area, px, py))) lots.push(lot);
    }
  }
  if (lots.length === 0) lots.push(rotatedRect(x, y + 2, step * 0.6, step * 0.6, angle));
  lots.sort((a, b) => a[0][1] + a[2][1] - b[0][1] - b[2][1]);
  for (const lot of lots) {
    if (lots.length > 3 && random() < 0.1) {
      sheet.fill(circlePath((lot[0][0] + lot[2][0]) / 2, (lot[0][1] + lot[2][1]) / 2, step * 0.28), "bush");
      continue;
    }
    drawBlock(sheet, lot, heights[Math.floor(random() * heights.length)], style);
  }
}

/** Um veleiro: o casco apontando para `angle` e a vela sempre em pé. */
export function drawSailboat(sheet: SceneSheet, x: number, y: number, size: number, angle: number): void {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const hull: Point[] = [[-1, -0.36], [0.45, -0.36], [1, 0], [0.45, 0.36], [-1, 0.36]];
  sheet.fill(polygonPath(hull.map(([px, py]) => [x + (px * cos - py * sin) * size, y + (px * sin + py * cos) * size])), "boat");
  sheet.fill(polygonPath([[x - 1, y - size * 1.5], [x + size * 0.9, y - 3], [x - 1, y - 3]]), "sail");
}

/** Uma montanha com neve no pico. */
export function drawMountains(sheet: SceneSheet, spots: readonly Spot[]): void {
  for (const { x, y, size } of byDepth(spots)) {
    sheet.fill(polygonPath([[x - size * 0.8, y], [x, y - size], [x + size * 0.1, y]]), "rock");
    sheet.fill(polygonPath([[x + size * 0.1, y], [x, y - size], [x + size * 0.8, y]]), "rock-deep");
    sheet.fill(
      polygonPath([[x - size * 0.28, y - size * 0.65], [x, y - size], [x + size * 0.28, y - size * 0.65], [x + size * 0.05, y - size * 0.74]]),
      "snow"
    );
  }
}

export function drawPalms(sheet: SceneSheet, spots: readonly Point[]): void {
  let trunks = "";
  let leaves = "";
  for (const [x, y] of spots) {
    trunks += linePath([[x, y], [x + 2, y - 22]]);
    for (let leaf = 0; leaf < 6; leaf++) {
      const angle = (leaf * Math.PI) / 3 + 0.3;
      const round = (value: number) => value.toFixed(1);
      leaves +=
        `M${round(x + 2)},${round(y - 22)}q${round(8 * Math.cos(angle))},${round(8 * Math.sin(angle) - 6)} ` +
        `${round(16 * Math.cos(angle))},${round(10 * Math.sin(angle))}`;
    }
  }
  sheet.line(trunks, "trunk", 3.5);
  sheet.line(leaves, "palm", 4.5);
}

export interface Field {
  x: number;
  y: number;
  width: number;
  height: number;
  crop: "crop-lime" | "crop-gold" | "crop-green";
}

/** Plantações: um retângulo de cantos macios com os sulcos. */
export function drawFields(sheet: SceneSheet, fields: readonly Field[]): void {
  for (const { x, y, width, height, crop } of fields) {
    const [topLeft, topRight, bottomRight, bottomLeft] = rotatedRect(x, y, width, height, -0.05);
    sheet.fill(polygonPath([topLeft, topRight, bottomRight, bottomLeft]), crop, 8);
    let furrows = "";
    for (let index = 1; index < 8; index++) {
      const t = index / 8;
      furrows += linePath([
        [topLeft[0] + (topRight[0] - topLeft[0]) * t, topLeft[1] + (topRight[1] - topLeft[1]) * t],
        [bottomLeft[0] + (bottomRight[0] - bottomLeft[0]) * t, bottomLeft[1] + (bottomRight[1] - bottomLeft[1]) * t],
      ]);
    }
    sheet.line(furrows, "furrow", 2.5);
  }
}
