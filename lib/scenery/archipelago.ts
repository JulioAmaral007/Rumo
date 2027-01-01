/** O desenho do mapa do patrimônio: o mar, a cidade com o porto e as ilhas. As posições vêm de `archipelago-layout.ts`. */
import type { IslandId } from "@/types/investment-map";

import type { PlacedIsland, PlacedPart } from "./archipelago-layout";
import {
  blob,
  createRandom,
  inflate,
  isInside,
  linePath,
  polygonArea,
  polygonPath,
  rotatedRect,
  scatterInside,
  smoothCurve,
  type Point,
} from "./geometry";
import {
  createSheet,
  drawBlock,
  drawCity,
  drawHouses,
  drawPines,
  drawSailboat,
  type SceneLayer,
  type SceneSheet,
} from "./shapes";

/** O contorno de um pedaço de terra: irregular, mas com a área exata do valor dele. */
function getOutline({ x, y, radius }: PlacedPart, seed: number, stretch: number): Point[] {
  const shape = blob(seed, 0, 0, stretch, 1 / stretch, 0.07);
  const scale = Math.sqrt((Math.PI * radius * radius) / polygonArea(shape));
  return shape.map(([px, py]) => [x + px * scale, y + py * scale]);
}

function drawReserve(sheet: SceneSheet, area: readonly Point[], { x, y, radius: r }: PlacedPart, seed: number): void {
  const random = createRandom(seed);
  sheet.fill(polygonPath(blob(5, x - r * 0.42, y - r * 0.12, r * 0.52, r * 0.38, 0.1)), "land-deep");
  sheet.fill(polygonPath(blob(8, x + r * 0.5, y + r * 0.2, r * 0.42, r * 0.32, 0.1)), "land-deep");
  const lake = blob(9, x + r * 0.08, y - r * 0.2, r * 0.27, r * 0.16, 0.08);
  sheet.fill(polygonPath(lake), "lake");
  // Numa ilha pequena, rua, casas e árvores encolhem ou saem: elas têm tamanho fixo.
  const isRoomy = r > 110;
  const street: Point[] = [[x - r * 0.9, y + r * 0.32], [x - r * 0.4, y + r * 0.3], [x, y + r * 0.12], [x + r * 0.42, y + r * 0.02], [x + r * 0.9, y - r * 0.2]];
  if (r > 45) sheet.line(linePath(smoothCurve(street)), "street", isRoomy ? 9 : 5);
  if (r > 60) {
    const houses: Point[] = [[x - r * 0.5, y + r * 0.24], [x + r * 0.2, y + r * 0.25], [x - r * 0.22, y + r * 0.16], [x + r * 0.6, y - r * 0.16], [x + r * 0.02, y + r * 0.4]];
    drawHouses(sheet, isRoomy ? houses : houses.slice(0, 2));
  }
  const shore = inflate(lake, x + r * 0.08, y - r * 0.2, 12);
  const treeSize = isRoomy ? 7 : 5;
  const spots = scatterInside(random, inflate(area, x, y, isRoomy ? -13 : -8), isRoomy ? 150 : 40, isRoomy ? 13 : 9)
    .filter(
      ([px, py]) =>
        !isInside(shore, px, py) &&
        Math.abs(py - (y + r * 0.14 - (px - x) * 0.24)) > (isRoomy ? 24 : 14) &&
        !(Math.abs(px - x) < r * 0.3 && py > y + r * 0.05)
    )
    .map(([px, py]) => ({ x: px, y: py + 8, size: treeSize + random() * 5 }));
  drawPines(sheet, spots);
}

function drawPart(sheet: SceneSheet, kind: IslandId, area: readonly Point[], part: PlacedPart, seed: number): void {
  const { x, y, radius: r } = part;
  const random = createRandom(seed);
  switch (kind) {
    case "reserve":
      return drawReserve(sheet, area, part, seed);
    case "fii":
      return drawCity(sheet, { area: inflate(area, x, y, -5), x, y: y + 4, step: 19, heights: [7, 10, 13, 17], angle: -0.2, random, style: { roof: "roof", wall: "wall" } });
    case "international":
      return drawCity(sheet, { area: inflate(area, x, y, -6), x, y: y + 8, step: Math.min(25, Math.max(r * 0.6, 14)), heights: r > 40 ? [18, 28, 38, 50] : [10, 16, 24], angle: 0.16, random, style: { roof: "glass-roof", wall: "glass-wall" } });
    case "stock":
      return drawCity(sheet, { area: inflate(area, x, y, -4), x, y: y + 4, step: 17, heights: [9, 14, 20], angle: 0.32, random, style: { roof: "mint-roof", wall: "mint-wall" } });
    case "crypto":
      return drawCity(sheet, { area: inflate(area, x, y, -4), x, y: y + 5, step: 16, heights: [8, 14, 20], angle: 0.5, random, style: { roof: "coin", wall: "pier" } });
    case "gold":
      sheet.fill(polygonPath(inflate(area, x, y, -r * 0.3)), "gold-mid");
      sheet.fill(polygonPath(inflate(area, x, y, -r * 0.56)), "gold-deep");
      if (r > 24) {
        drawPines(sheet, [{ x: x - r * 0.8, y: y + r * 0.42, size: 6 }, { x: x + r * 0.72, y: y + r * 0.4, size: 7 }, { x: x + r * 0.5, y: y - r * 0.5, size: 6 }]);
      }
      return;
    case "treasury": {
      // Um prédio público, com colunas e frontão.
      const scale = Math.min(r / 24, 1);
      drawBlock(sheet, rotatedRect(x, y + 3 * scale, 26 * scale, 17 * scale), 6 * scale, { roof: "stone", wall: "wall" });
      const columns = [-9, -3, 3, 9].map((dx) => polygonPath(rotatedRect(x + dx * scale, y + 4 * scale, 2.6 * scale, 12 * scale)));
      sheet.fill(columns.join(""), "wall");
      sheet.fill(polygonPath([[x - 16 * scale, y - 5 * scale], [x, y - 17 * scale], [x + 16 * scale, y - 5 * scale]]), "house");
    }
  }
}

/** A semente e a proporção de cada tipo de terra: cada ilha tem sempre o mesmo contorno. */
const SHAPES: Record<IslandId, { seed: number; stretch: number }> = {
  reserve: { seed: 4, stretch: 1.12 },
  fii: { seed: 12, stretch: 1.06 },
  international: { seed: 21, stretch: 1.06 },
  gold: { seed: 27, stretch: 1.1 },
  crypto: { seed: 33, stretch: 1.08 },
  treasury: { seed: 41, stretch: 1.12 },
  stock: { seed: 52, stretch: 1.08 },
};

export interface IslandDrawing {
  id: IslandId;
  /** A água rasa em volta, que fica por baixo de todas as ilhas. */
  outlines: { x: number; y: number; points: Point[] }[];
  layers: SceneLayer[];
}

export function drawIsland(island: PlacedIsland<IslandId>): IslandDrawing {
  const sheet = createSheet();
  const { seed, stretch } = SHAPES[island.id];
  const outlines = island.parts.map((part, index) => {
    const points = getOutline(part, seed + index, stretch);
    sheet.fill(polygonPath(inflate(points, part.x, part.y, Math.min(7, 3 + part.radius * 0.08))), "sand");
    sheet.fill(polygonPath(points), island.id === "gold" ? "gold" : "land");
    drawPart(sheet, island.id, points, part, seed + index + 3);
    return { x: part.x, y: part.y, points };
  });
  return { id: island.id, outlines, layers: sheet.layers };
}

interface SeaInput {
  width: number;
  height: number;
  islands: readonly IslandDrawing[];
  placed: readonly PlacedIsland<IslandId>[];
  /** Numa tela pequena, as faixas de água rasa são mais estreitas. */
  isCompact: boolean;
}

/** A água rasa em volta das ilhas e as ondas no resto. */
export function drawSea({ width, height, islands, placed, isCompact }: SeaInput): SceneLayer[] {
  const sheet = createSheet();
  const outlines = islands.flatMap((island) => island.outlines);
  const [wide, narrow] = isCompact ? [20, 11] : [46, 24];
  for (const { x, y, points } of outlines) sheet.fill(polygonPath(inflate(points, x, y, wide)), "shallow", isCompact ? 10 : 26);
  for (const { x, y, points } of outlines) sheet.fill(polygonPath(inflate(points, x, y, narrow)), "shore", isCompact ? 5 : 10);
  const random = createRandom(17);
  const count = Math.round((width * height) / 13_000);
  let waves = "";
  for (let index = 0; index < count; index++) {
    const x = random() * width;
    const y = random() * height;
    if (placed.some((island) => Math.hypot(x - island.x, y - island.y) < island.radius * 1.15 + 50)) continue;
    waves += `M${x.toFixed(1)},${y.toFixed(1)}q6,-5 12,0q6,5 12,0`;
  }
  sheet.line(waves, "wave", 2.5, 0.55);
  return sheet.layers;
}

/** Uns poucos barcos soltos, só onde há mar de verdade. */
export function drawBoats(width: number, top: number, bottom: number, isOpenSea: (x: number, y: number) => boolean): SceneLayer[] {
  const sheet = createSheet();
  const random = createRandom(29);
  const wanted = Math.min(Math.round(width / 260), 7);
  for (let attempt = 0, count = 0; attempt < 120 && count < wanted; attempt++) {
    const x = 24 + random() * (width - 48);
    const y = top + random() * (bottom - top);
    if (!isOpenSea(x, y)) continue;
    drawSailboat(sheet, x, y, 10 + random() * 4, random() * 0.8 - 0.4);
    count++;
  }
  return sheet.layers;
}

export interface Mainland {
  layers: SceneLayer[];
  /** A ponta do píer, de onde o barco sai. */
  port: Point;
  outline: Point[];
}

function finishCoast(sheet: SceneSheet, coast: readonly Point[], isCompact: boolean): void {
  const path = polygonPath(coast);
  sheet.fill(path, "shallow", isCompact ? 44 : 84);
  sheet.fill(path, "shore", isCompact ? 24 : 46);
  sheet.fill(path, "sand", isCompact ? 9 : 14);
  sheet.fill(path, "land");
}

/** Tela larga: a cidade no canto de baixo, à esquerda, com a costa subindo até o píer. `left` é onde a página começa; `height`, a base da cidade. */
export function drawCornerMainland(left: number, height: number): Mainland {
  const sheet = createSheet();
  // As medidas do design, contadas da base do mapa.
  const at = (x: number, y: number): Point => [left + x, height + y - 860];
  const outline: Point[] = [
    [-60, height - 330],
    ...smoothCurve([[-60, height - 312], at(-40, 552), at(90, 540), at(210, 570), at(330, 576), at(398, 612), at(404, 676), at(380, 740), at(420, 880), at(420, 940)]),
    [-60, height + 80],
  ];
  finishCoast(sheet, outline, false);
  const [hillX, hillY] = at(90, 800);
  sheet.fill(polygonPath(blob(5, hillX, hillY, 190, 110, 0.1)), "land-deep");
  sheet.line(linePath([[-60, at(0, 640)[1]], at(180, 648), at(360, 640)]), "street", 13);
  const random = createRandom(6);
  const city: Point[] = [at(20 - left, 664), at(350, 664), at(372, 860), at(20 - left, 860)];
  const [cityX, cityY] = at(175 - left / 2, 750);
  drawCity(sheet, { area: city, x: cityX, y: cityY, step: 30, heights: [8, 12, 16, 22], angle: -0.03, random, style: { roof: "roof", wall: "wall" } });
  const woods: Point[] = [[10, at(0, 588)[1]], at(320, 604), at(340, 626), [10, at(0, 626)[1]]];
  drawPines(sheet, scatterInside(random, woods, 26 + Math.round(left / 16), 20).map(([x, y]) => ({ x, y: y + 6, size: 8 })));
  sheet.line(linePath([at(372, 640), at(424, 640)]), "pier", 10);
  sheet.line(linePath([at(396, 640), at(396, 662)]), "pier", 7);
  return { layers: sheet.layers, port: at(446, 640), outline };
}

/** Tela estreita: a terra é o chão dos painéis, de um lado a outro, com o píer saindo da praia. */
export function drawShoreMainland(width: number, height: number, coastY: number): Mainland {
  const sheet = createSheet();
  const wave = Array.from({ length: 7 }, (_, index): Point => [-40 + ((width + 80) * index) / 6, coastY + Math.sin(index * 1.7 + 0.6) * 9]);
  const outline: Point[] = [...smoothCurve(wave), [width + 40, height + 60], [-40, height + 60]];
  finishCoast(sheet, outline, true);
  const pierX = Math.round(width * 0.14);
  sheet.line(linePath([[pierX, coastY + 14], [pierX, coastY - 20]]), "pier", 7);
  const random = createRandom(6);
  const trees = Array.from({ length: Math.round(width / 34) }, () => ({ x: random() * width, y: coastY + 26 + random() * 10, size: 5 + random() * 3 }));
  drawPines(sheet, trees.filter(({ x }) => Math.abs(x - pierX) > 22));
  return { layers: sheet.layers, port: [pierX, coastY - 34], outline };
}
