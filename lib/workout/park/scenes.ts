/**
 * Um parque para cada ficha (design "Treino" de 31/12/2026): a pista de atletismo, as quadras, a subida do morro e a
 * beira do riacho. Cada um tem o percurso do treino e o que há em volta. As medidas são as do desenho original; os
 * caminhos e o riacho seguem além dele, porque aqui o mapa é o fundo da página e vai de uma borda à outra da janela.
 */
import type { SessionId } from "@/lib/workout/plan";

import { Sheet, type ParkLayer, type ParkTone } from "./drawing";
import {
  createBlob,
  createOval,
  createPlacer,
  createRandom,
  createRect,
  densify,
  distanceBetween,
  getBounds,
  inflate,
  measureLength,
  roundCorners,
  smooth,
  toCircle,
  toLine,
  toShape,
  type Bounds,
  type Point,
} from "./geometry";

/** Uma elipse onde não nasce árvore. */
export type Clearing = readonly [x: number, y: number, radiusX: number, radiusY: number];

interface Scene {
  sheet: Sheet;
  route: Point[];
  clearings: Clearing[];
  /** Caminhos de passeio: as árvores ficam ao lado, não em cima. */
  paths: Point[][];
  /** O que fica por cima das árvores. */
  top: ParkLayer[];
}

export interface Park {
  name: string;
  /** O percurso, do começo à bandeira. */
  route: Point[];
  length: number;
  bounds: Bounds;
  /** O chão e as construções, por baixo das árvores. */
  ground: ParkLayer[];
  /** O caminho de terra e o que passa por cima das árvores. */
  top: ParkLayer[];
  clearings: Clearing[];
  paths: Point[];
  trees: "round" | "pine";
}

const TRAIL_WIDTH = 36;
const PATH_WIDTH = 20;

function drawTrack(): Scene {
  const sheet = new Sheet();
  const [x, y, angle] = [880, 392, -0.05];
  const place = createPlacer(x, y, angle);
  const lap = createOval(x, y, 620, 330, angle, 30);
  const paths: Point[][] = [
    [[-900, 730], [-20, 700], [440, 690], [700, 640], [1100, 650], [1230, 700], [1420, 740], [2400, 800]],
    [[560, 200], [540, 90], [600, -20], [640, -500]],
  ];

  sheet.hills([[200, 640, 230, 150], [1290, 150, 170, 120], [520, 90, 220, 90], [1220, 660, 210, 120]]);
  sheet.stroke(paths.map(toLine).join(""), "path", PATH_WIDTH);
  sheet.stroke(toShape(lap), "lane", 74);
  for (const offset of [-24, -8, 8, 24]) sheet.stroke(toShape(inflate(lap, x, y, offset)), "line", 2, 0.7);
  sheet.football(x, y, 300, 170, angle);

  const [standX, standY] = place(-30, -224);
  const stand = sheet.building(createRect(standX, standY - 6, 330, 30, angle), 26, "roof", "wall");
  const benches = [10, 20].map((drop) =>
    toLine([[stand[0][0] + 6, stand[0][1] + drop], [stand[1][0] - 6, stand[1][1] + drop]])
  );
  sheet.stroke(benches.join(""), "tile", 4);

  // Uma volta na pista: entra embaixo, contorna e para antes de fechar.
  const bend = (centre: number, from: number, to: number) =>
    Array.from({ length: 16 }, (_, index) => {
      const turn = from + ((to - from) * (index + 1)) / 16;
      return place(centre + 165 * Math.cos(turn), 165 * Math.sin(turn));
    });
  const entrance: Point[] = [[470, 640], [560, 606], place(-190, 172)];
  sheet.stroke(toLine(entrance), "trail", 34);
  const route = [
    ...entrance,
    place(-130, 165),
    place(145, 165),
    ...bend(145, Math.PI / 2, -Math.PI / 2),
    place(-145, -165),
    ...bend(-145, -Math.PI / 2, -Math.PI * 1.28),
  ];

  return { sheet, route, paths, top: [], clearings: [[x, y, 390, 235], [standX, standY - 16, 200, 50]] };
}

function drawCourts(): Scene {
  const sheet = new Sheet();
  const paths: Point[][] = [
    [[-900, 800], [-20, 720], [452, 664]],
    [[1250, 170], [1420, 140], [2400, 60]],
  ];

  sheet.hills([[210, 650, 230, 160], [1330, 420, 120, 230], [470, 60, 260, 100]]);
  sheet.stroke(paths.map(toLine).join(""), "path", PATH_WIDTH);
  sheet.basketball(615, 250, 170, 104, "court-orange");
  sheet.tennis(615, 405, 170, 104, "court-blue");
  sheet.football(960, 250, 330, 176);
  sheet.basketball(880, 566, 180, 104, "court-violet");
  sheet.tennis(1150, 560, 170, 104, "court-blue");
  sheet.tennis(690, 585, 150, 96, "court-orange");
  sheet.building(createRect(1150, 420, 130, 44), 24, "tile", "wall");

  const route = roundCorners(
    [
      [452, 664], [486, 664], [486, 500], [486, 168], [740, 168], [740, 492],
      [1010, 492], [1010, 640], [1262, 640], [1262, 372], [1262, 300],
    ],
    30
  );
  return {
    sheet,
    route,
    paths,
    top: [{ d: toLine(route), stroke: "trail", width: TRAIL_WIDTH }],
    clearings: [
      [615, 250, 120, 80], [615, 405, 120, 80], [960, 250, 190, 116], [880, 566, 116, 78],
      [1150, 560, 110, 78], [690, 585, 100, 74], [1150, 410, 90, 50],
    ],
  };
}

function drawHill(): Scene {
  const sheet = new Sheet();
  const levels: ParkTone[] = ["hill-1", "hill-2", "hill-3", "hill-2", "hill-1", "ground"];
  levels.forEach((tone, level) => {
    const blob = createBlob(createRandom(11), 885, 392 - level * 7, 440 - level * 72, 300 - level * 49, 0.07);
    sheet.fill(toShape(blob), tone);
  });
  sheet.hills([[180, 660, 240, 150], [1310, 700, 160, 110], [330, 90, 220, 100]]);

  const climb: Point[] = [[470, 652], [560, 640]];
  for (let step = 2; step <= 60; step += 4) {
    const turn = Math.PI * (0.72 - (step / 60) * 3.5);
    const reach = 1 - (step / 60) * 0.84;
    climb.push([885 + 355 * reach * Math.cos(turn), 380 + 238 * reach * Math.sin(turn)]);
  }
  const route = smooth(climb);
  const [summitX, summitY] = route[route.length - 1];
  const summit = new Sheet();
  summit.stroke(toLine(route), "trail", TRAIL_WIDTH);
  summit.building(createRect(summitX + 10, summitY - 58, 34, 26), 16, "tile", "line");
  return { sheet, route, paths: [], top: summit.layers, clearings: [] };
}

const FLOWER_BEDS: readonly (readonly [tone: ParkTone, x: number, y: number])[] = [
  ["flower-pink", 700, 520],
  ["flower-yellow", 1150, 60],
  ["flower-violet", 940, 520],
  ["flower-yellow", 420, 500],
  ["flower-pink", 900, 180],
  ["flower-violet", 1330, 560],
];

function drawStream(): Scene {
  const sheet = new Sheet();
  const random = createRandom(8);
  const stream = smooth([
    [120, -520], [250, -240], [330, -40], [470, 90], [640, 190], [650, 350], [760, 450], [930, 420], [1010, 300],
    [1120, 230], [1230, 330], [1210, 500], [1300, 640], [1440, 700], [1720, 860], [1900, 1200], [2300, 1600],
  ]);
  const route = smooth([
    [470, 650], [500, 540], [500, 400], [570, 300], [720, 280], [830, 340], [840, 460], [780, 580],
    [880, 640], [1030, 580], [1080, 440], [1000, 200], [1090, 150], [1200, 170], [1290, 300], [1310, 420],
  ]);
  const paths: Point[][] = [[[-900, 790], [-20, 690], [470, 650]]];

  sheet.hills([[190, 660, 230, 140], [1290, 220, 150, 150], [640, 90, 260, 90], [1050, 640, 230, 100]]);
  sheet.stroke(toLine(stream), "shore", 88);
  sheet.stroke(toLine(stream), "water", 62);
  sheet.stroke(paths.map(toLine).join(""), "path", PATH_WIDTH);

  // Uma ponte em cada travessia: os trechos do percurso a menos de 52 do meio do riacho.
  const banks = densify(stream);
  let crossing: Point[] = [];
  for (const point of densify(route)) {
    if (banks.some((bank) => distanceBetween(bank, point) < 52)) crossing.push(point);
    else {
      if (crossing.length > 1) sheet.stroke(toLine(crossing), "bridge", 52);
      crossing = [];
    }
  }

  for (const [tone, x, y] of FLOWER_BEDS) {
    const flowers = Array.from({ length: 26 }, () => {
      const turn = random() * 2 * Math.PI;
      const reach = Math.sqrt(random()) * 42;
      return toCircle(x + reach * Math.cos(turn) * 1.3, y + reach * Math.sin(turn), 3.6 + random() * 2.5);
    });
    sheet.fill(toShape(createBlob(createRandom(x), x, y, 66, 50, 0.08)), "hill-3");
    sheet.fill(flowers.join(""), tone);
  }
  sheet.building(createRect(610, 470, 60, 36, -0.2), 14, "tile", "line");

  return {
    sheet,
    route,
    paths,
    top: [{ d: toLine(route), stroke: "trail", width: TRAIL_WIDTH }],
    clearings: [
      ...banks.filter((_, index) => index % 4 === 0).map(([x, y]) => [x, y, 58, 58] as const),
      ...FLOWER_BEDS.map(([, x, y]) => [x, y, 74, 58] as const),
      [610, 460, 56, 44],
    ],
  };
}

const PARKS: Record<SessionId, { name: string; draw: () => Scene; trees: Park["trees"] }> = {
  pu: { name: "Pista de atletismo", draw: drawTrack, trees: "round" },
  pl: { name: "Quadras", draw: drawCourts, trees: "round" },
  pe: { name: "Subida do morro", draw: drawHill, trees: "pine" },
  cp: { name: "Beira do riacho", draw: drawStream, trees: "round" },
};

const drawn = new Map<SessionId, Park>();

/** O parque de uma ficha. É sempre o mesmo, então é desenhado uma vez só. */
export function getPark(session: SessionId): Park {
  const known = drawn.get(session);
  if (known) return known;
  const { name, draw, trees } = PARKS[session];
  const { sheet, route, clearings, paths, top } = draw();
  const park: Park = {
    name,
    route,
    length: measureLength(route),
    bounds: getBounds(route),
    ground: sheet.layers,
    top,
    clearings,
    paths: paths.flatMap(densify),
    trees,
  };
  drawn.set(session, park);
  return park;
}
