import { blob, densify, isNear, line, polygon, scatter, smoothCurve, type Point } from "./geometry";
import { paintHouses, paintPines, repeatShapes } from "./nature";
import { DUNES, HILLS, MOUNTAINS } from "./palettes";
import type { MapDefinition } from "./sheet";

/** Espaço livre dos dois lados da trilha. */
const TRAIL_CLEARANCE = 34;
const TRAIL_WIDTH = 34;

type Ellipse = readonly [x: number, y: number, radiusX: number, radiusY: number];

/** A semente sai da largura, para as cópias de uma forma serem iguais a ela. */
const ellipse = ([x, y, radiusX, radiusY]: Ellipse, scale: number, lift = 0) =>
  polygon(blob(Math.round(radiusX * 7 + radiusY), x, y - lift, radiusX * scale, radiusY * scale, 0.1));

function hills(): MapDefinition {
  const route = smoothCurve([
    [470, 640], [500, 540], [640, 500], [660, 400], [540, 320], [590, 200], [760, 190], [800, 320], [760, 450],
    [860, 560], [1010, 540], [1010, 410], [920, 320], [980, 210], [1130, 230], [1190, 350], [1150, 480], [1240, 560],
  ]);
  const nearRoute = densify(route);
  const river = smoothCurve([
    [-1500, 470], [-700, 380], [-60, 420], [160, 470], [330, 420], [430, 520], [600, 610], [800, 700], [1000, 690],
    [1200, 800], [1420, 830], [2100, 760], [2900, 860],
  ]);
  const nearRiver = densify(river);
  const shapes: Ellipse[] = [
    [250, 250, 300, 220], [720, 90, 300, 170], [1180, 130, 280, 200], [880, 440, 260, 180], [420, 760, 330, 200],
    [1200, 700, 320, 190], [80, 620, 260, 200],
  ];
  const slopes = [HILLS.slope1, HILLS.slope2, HILLS.slope3, HILLS.slope4];

  return {
    name: "Serra",
    ground: HILLS.road,
    route,
    draw: (sheet, bounds) => {
      for (const shape of repeatShapes(shapes, bounds)) {
        slopes.forEach((fill, index) => sheet.add(ellipse(shape, 1 - index * 0.23, index * 8), { fill }));
      }
      sheet.add(line(river), { stroke: HILLS.water, width: 20 });
      const pines = scatter(bounds, 52, 13, (x, y) => !isNear(nearRoute, x, y, TRAIL_CLEARANCE) && !isNear(nearRiver, x, y, 24));
      paintPines(sheet, pines.map(({ x, y, random }) => ({ x, y, size: 7 + random() * 6 })), HILLS);
      paintHouses(sheet, [[700, 280], [900, 480], [1080, 330], [560, 430], [1100, 560], [440, 250]], HILLS);
      sheet.add(line(route), { stroke: HILLS.trail, width: TRAIL_WIDTH });
    },
  };
}

function mountains(): MapDefinition {
  const route = smoothCurve([
    [480, 640], [590, 600], [620, 480], [500, 420], [490, 300], [620, 250], [720, 350], [730, 480], [830, 580],
    [960, 560], [980, 430], [880, 340], [930, 220], [1070, 200], [1130, 310], [1090, 430], [1180, 520], [1270, 450],
  ]);
  const nearRoute = densify(route);
  const slopes: Ellipse[] = [[200, 500, 320, 200], [800, 200, 340, 150], [1150, 650, 330, 190], [560, 720, 300, 150]];
  const peaks: [number, number, number][] = [
    [330, 150, 120], [470, 110, 90], [780, 90, 110], [900, 120, 80], [1270, 230, 130], [1180, 130, 80], [830, 470, 62],
    [1040, 330, 50], [1320, 640, 110], [120, 420, 120], [230, 760, 130], [390, 560, 62], [700, 740, 90], [980, 760, 100],
  ];
  const isLake = (x: number, y: number) => Math.hypot((x - 610) / 86, (y - 395) / 52) <= 1;

  return {
    name: "Montanha",
    ground: MOUNTAINS.road,
    route,
    draw: (sheet, bounds) => {
      for (const shape of repeatShapes(slopes, bounds)) {
        sheet.add(ellipse(shape, 1), { fill: MOUNTAINS.slope1 });
        sheet.add(ellipse(shape, 0.65), { fill: MOUNTAINS.slope2 });
      }
      sheet.add(polygon(blob(3, 610, 395, 74, 38, 0.08)), { fill: MOUNTAINS.water });
      for (const [x, y, h] of repeatShapes(peaks, bounds).sort((a, b) => a[1] - b[1])) {
        const ridge: Point = [x + h * 0.04, y - h * 0.55];
        sheet.add(polygon([[x - h * 0.8, y], [x, y - h], [x + h * 0.1, y]]), { fill: MOUNTAINS.rockLight });
        sheet.add(polygon([[x + h * 0.1, y], [x, y - h], [x + h * 0.8, y]]), { fill: MOUNTAINS.rockDark });
        sheet.add(polygon([[x - h * 0.3, y - h * 0.62], [x, y - h], ridge, [x - h * 0.1, y - h * 0.7]]), { fill: MOUNTAINS.snow });
        sheet.add(polygon([ridge, [x, y - h], [x + h * 0.3, y - h * 0.62], [x + h * 0.16, y - h * 0.7]]), {
          fill: MOUNTAINS.snowShade,
        });
      }
      const pines = scatter(bounds, 84, 8, (x, y) => !isNear(nearRoute, x, y, TRAIL_CLEARANCE) && !isLake(x, y));
      paintPines(sheet, pines.map(({ x, y, random }) => ({ x, y, size: 7 + random() * 6 })), MOUNTAINS, MOUNTAINS.snow);
      paintHouses(sheet, [[790, 420], [1030, 500], [560, 540], [1180, 420]], MOUNTAINS);
      sheet.add(line(route), { stroke: MOUNTAINS.trail, width: TRAIL_WIDTH });
    },
  };
}

const round = (value: number) => Math.round(value * 10) / 10;

function dunes(): MapDefinition {
  const route = smoothCurve([
    [480, 640], [470, 520], [570, 440], [700, 470], [780, 390], [700, 290], [560, 270], [600, 170], [780, 170],
    [920, 250], [900, 380], [860, 500], [960, 590], [1110, 560], [1150, 440], [1060, 340], [1130, 220], [1260, 230],
  ]);
  const nearRoute = densify(route);
  const lakes: Ellipse[] = [
    [620, 365, 78, 34], [840, 300, 44, 30], [1010, 470, 74, 36], [1240, 360, 78, 44], [400, 380, 66, 34], [740, 600, 70, 30],
    [980, 150, 66, 28], [250, 700, 100, 44], [1240, 640, 90, 38], [120, 300, 84, 38], [420, 130, 74, 30], [560, 760, 90, 34],
    [980, 740, 90, 34],
  ];

  return {
    name: "Dunas",
    ground: DUNES.road,
    route,
    draw: (sheet, bounds) => {
      let crests = "";
      let shades = "";
      for (const { x, y, random } of scatter(bounds, 118, 1, () => true)) {
        const [width, height] = [90 + random() * 130, 20 + random() * 26].map(round);
        const start = `M${round(x)},${round(y)}`;
        const middle = round(width / 2);
        crests += `${start}q${middle},${round(-height * 1.6)} ${width},0q${-middle},${round(-height * 0.2)} ${-width},0Z`;
        shades += `${start}q${middle},${round(-height * 0.2)} ${width},0q${round(-width * 0.45)},${height} ${-width},0Z`;
      }
      sheet.add(crests, { fill: DUNES.crest });
      sheet.add(shades, { fill: DUNES.shade });

      const allLakes = repeatShapes(lakes, bounds);
      const water = (margin: number) =>
        allLakes
          .map(([x, y, radiusX, radiusY]) =>
            polygon(blob(radiusX + radiusY, x, y, radiusX + margin, radiusY + margin * 0.8, 0.1))
          )
          .join("");
      sheet.add(water(9), { fill: DUNES.shallow });
      sheet.add(water(0), { fill: DUNES.water });

      // Palmeiras só na beira das lagoas.
      const palms = scatter(bounds, 119, 5, (x, y) => {
        const distances = allLakes.map(([cx, cy, rx, ry]) => Math.hypot((x - cx) / (rx + 22), (y - cy) / (ry + 22)));
        const closest = Math.min(...distances);
        return closest > 1 && closest < 1.35 && !isNear(nearRoute, x, y, 40);
      });
      let trunks = "";
      let leaves = "";
      for (const { x, y } of palms) {
        trunks += line([[x, y], [x + 2, y - 20]]);
        for (let index = 0; index < 6; index++) {
          const angle = (index * Math.PI) / 3 + 0.3;
          const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
          leaves += `M${round(x + 2)},${round(y - 20)}q${round(7 * cos)},${round(7 * sin - 6)} ${round(14 * cos)},${round(9 * sin)}`;
        }
      }
      sheet.add(trunks, { stroke: DUNES.trunk, width: 3 });
      sheet.add(leaves, { stroke: DUNES.palm, width: 4 });
      paintHouses(sheet, [[1190, 480], [800, 250], [520, 350]], DUNES);
      sheet.add(line(route), { stroke: DUNES.trail, width: TRAIL_WIDTH });
    },
  };
}

export const WILD_MAPS = { hills, mountains, dunes } as const;
