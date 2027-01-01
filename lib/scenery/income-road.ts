/**
 * A estrada até viver de renda: sai da cidade, passa pelo campo e pela serra e termina na praia. Deitada numa tela larga;
 * em pé (de cima para baixo) numa estreita, para nada rolar de lado.
 */
import {
  blob,
  createRandom,
  densify,
  isNear,
  linePath,
  measureLine,
  polygonPath,
  rotatedRect,
  smoothCurve,
  type Point,
} from "./geometry";
import {
  createSheet,
  drawCity,
  drawFields,
  drawHouses,
  drawMountains,
  drawPalms,
  drawPines,
  type Field,
  type SceneLayer,
  type SceneSheet,
  type Spot,
} from "./shapes";

export interface RoadScene {
  width: number;
  height: number;
  layers: SceneLayer[];
  road: Point[];
  /** O comprimento da estrada, em pixels. */
  length: number;
  /** A estrada em pontos próximos, para os nomes desviarem dela. */
  dense: Point[];
}

/** As medidas em que cada cenário foi desenhado: na tela, só as posições esticam, e as peças mantêm o tamanho. */
const WIDE = { width: 1384, height: 560 } as const;
const TALL = { width: 360, height: 780 } as const;

type Scale = (points: readonly Point[]) => Point[];

function drawHills(sheet: SceneSheet, hills: readonly (readonly [number, number, number, number])[]): void {
  for (const [x, y, radiusX, radiusY] of hills) {
    (["hill", "hill-mid", "hill-deep"] as const).forEach((color, level) => {
      const size = 1 - level * 0.27;
      sheet.fill(polygonPath(blob(Math.round(x), x, y - level * 7, radiusX * size, radiusY * size, 0.1)), color);
    });
  }
}

function drawGreaterCoast(sheet: SceneSheet, coast: readonly Point[], corners: readonly Point[], axis: 0 | 1): void {
  const shift = (amount: (index: number) => number) =>
    coast.map<Point>((point, index) => (axis === 0 ? [point[0] + amount(index), point[1]] : [point[0], point[1] + amount(index)]));
  sheet.fill(polygonPath([...shift(() => -58), ...corners]), "beach");
  sheet.fill(polygonPath([...coast, ...corners]), "surf");
  sheet.fill(polygonPath([...shift((index) => 34 + 6 * Math.sin(index)), ...corners]), "ocean");
  sheet.line(linePath(coast), "foam", 4, 0.8);
}

function drawParasols(sheet: SceneSheet, spots: readonly Point[]): void {
  sheet.fill(
    spots.map(([x, y]) => polygonPath(blob(1, x, y, 9, 9, 0))).join(""),
    "parasol"
  );
}

interface ForestInput {
  count: number;
  width: number;
  height: number;
  dense: readonly Point[];
  allows: (x: number, y: number) => boolean;
}

function scatterPines({ count, width, height, dense, allows }: ForestInput): Spot[] {
  const random = createRandom(31);
  const spots: Spot[] = [];
  for (let index = 0; index < count; index++) {
    const x = random() * width;
    const y = random() * height;
    const size = (7 + random() * 6) * 0.85;
    if (allows(x, y) && !isNear(dense, x, y, 32)) spots.push({ x, y, size });
  }
  return spots;
}

function finish(sheet: SceneSheet, road: Point[], dense: Point[], width: number, height: number): RoadScene {
  sheet.line(linePath(road), "street", 34);
  return { width, height, layers: sheet.layers, road, length: measureLine(road), dense };
}

function drawWide(width: number): RoadScene {
  const { height } = WIDE;
  const k = width / WIDE.width;
  const scale: Scale = (points) => points.map(([x, y]) => [x * k, y]);
  const road = smoothCurve(
    scale([[86, 420], [92, 260], [170, 120], [290, 110], [330, 240], [320, 400], [420, 480], [530, 430], [540, 290], [580, 130], [700, 100], [770, 210], [760, 370], [850, 480], [970, 430], [980, 270], [1020, 130], [1130, 120], [1170, 250], [1190, 350]])
  );
  const dense = densify(road);
  const sheet = createSheet();
  drawHills(
    sheet,
    ([[330, 520, 300, 120], [640, 60, 280, 130], [900, 330, 230, 190], [480, 280, 190, 120], [1000, 40, 220, 100], [150, 60, 200, 100]] as const).map(
      ([x, y, radiusX, radiusY]) => [x * k, y, radiusX * k, radiusY] as const
    )
  );
  const fields: Field[] = [
    { x: 212, y: 262, width: 92, height: 74, crop: "crop-lime" },
    { x: 212, y: 346, width: 92, height: 74, crop: "crop-gold" },
    { x: 430, y: 330, width: 96, height: 80, crop: "crop-green" },
    { x: 430, y: 238, width: 96, height: 84, crop: "crop-gold" },
    { x: 430, y: 150, width: 96, height: 74, crop: "crop-lime" },
    { x: 214, y: 452, width: 96, height: 70, crop: "crop-green" },
    { x: 650, y: 480, width: 96, height: 74, crop: "crop-gold" },
    { x: 650, y: 392, width: 96, height: 82, crop: "crop-lime" },
  ];
  drawFields(sheet, fields.map((field) => ({ ...field, x: field.x * k, width: field.width * Math.min(k, 1.15) })));
  const coast = Array.from({ length: 41 }, (_, index): Point => {
    const y = -30 + index * 16;
    return [1262 * k + 26 * Math.sin(y / 90), y];
  });
  drawGreaterCoast(sheet, coast, [[width + 56, 640], [width + 56, -30]], 0);
  const peaks: Spot[] = [[868, 330, 92], [905, 290, 74], [650, 250, 86], [690, 300, 66], [872, 150, 80], [1080, 300, 70]].map(([x, y, size]) => ({ x: x * k, y, size: size * Math.min(k, 1) }));
  drawMountains(sheet, peaks);
  drawCity(sheet, {
    area: rotatedRect(20, 330, 90, 380),
    x: 14,
    y: 330,
    step: 22,
    heights: [10, 16, 24, 34],
    angle: 0,
    random: createRandom(31),
    style: { roof: "roof", wall: "wall" },
  });
  drawPines(
    sheet,
    scatterPines({
      count: 330,
      width,
      height: height + 20,
      dense,
      allows: (x, y) => x > 540 * k && x < 1185 * k && !(x > 595 * k && x < 705 * k && y > 345),
    })
  );
  const beach = 1262 * k - 1262;
  drawPalms(sheet, [[1212, 90], [1226, 190], [1236, 290], [1222, 430], [1206, 510]].map(([x, y]): Point => [x + beach, y]));
  drawParasols(sheet, [[1238, 130], [1246, 235], [1240, 470], [1228, 545]].map(([x, y]): Point => [x + beach, y]));
  drawHouses(sheet, scale([[262, 205], [395, 415], [596, 330], [720, 440], [930, 200], [1100, 400]]));
  return finish(sheet, road, dense, width, height);
}

function drawTall(width: number): RoadScene {
  const { height } = TALL;
  const k = width / TALL.width;
  const scale: Scale = (points) => points.map(([x, y]) => [x * k, y]);
  const road = smoothCurve(
    scale([[54, 92], [180, 88], [292, 100], [320, 160], [272, 214], [160, 214], [58, 230], [40, 292], [92, 342], [205, 342], [300, 356], [320, 416], [268, 470], [160, 470], [58, 486], [40, 548], [92, 598], [205, 598], [292, 616], [308, 672]])
  );
  const dense = densify(road);
  const sheet = createSheet();
  drawHills(
    sheet,
    ([[70, 300, 150, 90], [300, 230, 150, 100], [90, 560, 170, 90], [290, 480, 140, 110]] as const).map(
      ([x, y, radiusX, radiusY]) => [x * k, y, radiusX * k, radiusY] as const
    )
  );
  const fields: Field[] = [
    { x: 196, y: 151, width: 74, height: 46, crop: "crop-gold" },
    { x: 104, y: 151, width: 74, height: 46, crop: "crop-lime" },
    { x: 236, y: 278, width: 74, height: 48, crop: "crop-green" },
    { x: 146, y: 278, width: 74, height: 48, crop: "crop-gold" },
  ];
  drawFields(sheet, fields.map((field) => ({ ...field, x: field.x * k })));
  const coast = Array.from({ length: 24 }, (_, index): Point => {
    const x = -20 + ((width + 40) * index) / 23;
    return [x, 728 + 9 * Math.sin(x / 60)];
  });
  drawGreaterCoast(sheet, coast, [[width + 20, height + 60], [-20, height + 60]], 1);
  drawMountains(sheet, [[150, 436, 60], [205, 440, 48], [236, 566, 58], [180, 572, 44]].map(([x, y, size]) => ({ x: x * k, y, size })));
  drawCity(sheet, {
    area: rotatedRect(width / 2, 30, width + 60, 50),
    x: width / 2,
    y: 30,
    step: 22,
    heights: [8, 14, 20, 26],
    angle: 0,
    random: createRandom(31),
    style: { roof: "roof", wall: "wall" },
  });
  drawPines(
    sheet,
    scatterPines({ count: Math.round(170 * k), width, height, dense, allows: (_, y) => y > 380 && y < 655 })
  );
  drawPalms(sheet, scale([[40, 706], [118, 700], [206, 712], [250, 698]]));
  drawParasols(sheet, scale([[78, 704], [164, 706], [338, 708]]));
  drawHouses(sheet, scale([[300, 285], [60, 415], [300, 545]]));
  return finish(sheet, road, dense, width, height);
}

/** A partir de quantos pixels de largura a estrada cabe deitada. */
export const WIDE_ROAD_MIN = 960;

export function drawIncomeRoad(width: number): RoadScene {
  return width >= WIDE_ROAD_MIN ? drawWide(width) : drawTall(width);
}
