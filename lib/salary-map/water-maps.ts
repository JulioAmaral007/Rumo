import { blob, boat, circle, line, polygon, randomAt, roundCorners, sample, type Point } from "./geometry";
import { buildCity, createGrid, getGridRange, paintCity, paintParks, streetRoute, type CityPlan } from "./city";
import { BEACH, CANALS, HARBOR, LAKE, RIVER_CITY } from "./palettes";
import type { MapDefinition } from "./sheet";

const isMultiple = (value: number, step: number) => ((value % step) + step) % step === 0;

function riverCity(): MapDefinition {
  const riverAt = (x: number) => 640 + 90 * Math.sin(x / 260 + 1) - x * 0.36;
  const parks = new Set(["3,2", "6,4", "7,4", "9,3", "1,1"]);
  const plan: CityPlan = {
    seed: 11,
    angle: -13,
    blockWidth: 140,
    blockHeight: 112,
    origin: [-60, 250],
    splits: [1, 2, 2, 2, 3],
    heights: [5, 7, 9, 11, 14, 18, 24],
    kindOf: ({ u, v, center, random }) => {
      if (Math.abs(center[1] - riverAt(center[0])) < 70 || parks.has(`${u},${v}`)) return "park";
      const isDowntown = u >= 0 && u <= 10 && v >= 0 && v <= 5;
      return !isDowntown && random() < 0.08 ? "park" : "buildings";
    },
    isBare: (x, y) => Math.abs(y - riverAt(x)) < 58,
  };
  const grid = createGrid(plan);

  return {
    name: "Cidade do rio",
    ground: RIVER_CITY.road,
    route: streetRoute(plan, [[3, 4.45], [3, 3], [5, 3], [5, 1], [6, 1], [6, 5], [8, 5], [8, 2], [9.75, 2]]),
    draw: (sheet, bounds) => {
      const city = buildCity(plan, bounds);
      const { minU, maxU, minV, maxV } = getGridRange(plan, bounds);
      const river = line(sample((x) => [x, riverAt(x)], bounds.minX - 80, bounds.maxX + 80, 20));
      // As ruas que cruzam o rio: uma a cada três numa direção, uma a cada duas na outra.
      let bridges = "";
      for (let u = minU; u <= maxU; u++) if (isMultiple(u - 2, 3)) bridges += line([grid(u, minV), grid(u, maxV)]);
      for (let v = minV; v <= maxV; v++) if (isMultiple(v - 1, 2)) bridges += line([grid(minU, v), grid(maxU, v)]);
      paintParks(sheet, city, RIVER_CITY);
      sheet.add(river, { stroke: RIVER_CITY.bank, width: 96 });
      sheet.add(river, { stroke: RIVER_CITY.water, width: 78 });
      sheet.add(bridges, { stroke: RIVER_CITY.road, width: 22 });
      paintCity(sheet, city, plan, RIVER_CITY);
    },
  };
}

function beach(): MapDefinition {
  const coastAt = (y: number) => 1130 + 46 * Math.sin(y / 170) - (y - 400) * 0.1;
  const plan: CityPlan = {
    seed: 21,
    angle: 8,
    blockWidth: 132,
    blockHeight: 106,
    origin: [-60, -150],
    splits: [1, 2, 2, 3],
    heights: [5, 7, 9, 12, 16],
    kindOf: ({ corners, random }) => {
      if (corners.some(([x, y]) => x > coastAt(y) - 74)) return null;
      return random() < 0.13 ? "park" : "buildings";
    },
  };

  return {
    name: "Praia",
    ground: BEACH.road,
    route: streetRoute(plan, [[5, 6.55], [5, 2], [6, 2], [6, 6], [7, 6], [7, 2], [8, 2], [8, 5.6]]),
    draw: (sheet, bounds) => {
      const [top, bottom] = [bounds.minY - 60, bounds.maxY + 60];
      const right = Math.max(bounds.maxX, 1400) + 100;
      const coast = sample((y) => [coastAt(y), y], top, bottom, 24);
      const last = coast[coast.length - 1][1];
      const sea: Point[] = [[right, last], [right, top]];
      const city = buildCity(plan, bounds);
      paintParks(sheet, city, BEACH);
      paintCity(sheet, city, plan, BEACH);
      sheet.add(polygon([...coast.map(([x, y]): Point => [x - 78, y]), ...sea]), { fill: BEACH.sand });
      sheet.add(polygon([...coast, ...sea]), { fill: BEACH.shallow });
      sheet.add(polygon([...coast.map(([x, y]): Point => [x + 44 + 9 * Math.sin(y / 20), y]), ...sea]), { fill: BEACH.water });
      sheet.add(line(coast), { stroke: BEACH.foam, width: 5, opacity: 0.8 });

      let umbrellas = "";
      let ribs = "";
      for (let row = Math.floor(bounds.minY / 38); row <= Math.ceil(bounds.maxY / 38); row++) {
        const y = row * 38;
        const x = coastAt(y) - 26 - randomAt(plan.seed, row, 0)() * 34;
        umbrellas += circle(x, y, 9);
        ribs += line([[x - 9, y], [x + 9, y]]) + line([[x, y - 9], [x, y + 9]]);
      }
      sheet.add(umbrellas, { fill: BEACH.umbrella });
      sheet.add(ribs, { stroke: BEACH.foam, width: 3 });
      const boats: [number, number, number][] = [[1262, 300, 26], [1300, 470, 18], [1245, 560, 20], [1330, 180, 16], [1500, 390, 24], [1590, 640, 20]];
      sheet.add(boats.map(([x, y, size]) => boat(x, y, size, -0.5)).join(""), { fill: BEACH.foam });
    },
  };
}

function lake(): MapDefinition {
  const [centerX, centerY] = [850, 380];
  const distanceTo = (x: number, y: number) => Math.hypot((x - centerX) / 232, (y - centerY) / 150);
  const plan: CityPlan = {
    seed: 33,
    angle: -5,
    blockWidth: 128,
    blockHeight: 104,
    origin: [-40, 120],
    splits: [1, 2, 2, 3],
    heights: [5, 8, 10, 14, 20],
    kindOf: ({ corners, center, random }) => {
      if (distanceTo(...center) < 1.02 || corners.some(([x, y]) => distanceTo(x, y) < 1.02)) return "park";
      return random() < 0.1 ? "park" : "buildings";
    },
    isBare: (x, y) => distanceTo(x, y) < 1.1,
  };
  const route = roundCorners(
    [
      [482, 640], [470, 470], [590, 420], [588, 300], [560, 205], [690, 178], [860, 172], [1040, 190], [1140, 290],
      [1150, 420], [1080, 545], [920, 590], [730, 592], [640, 545],
    ],
    60
  );

  return {
    name: "Lagoa",
    ground: LAKE.road,
    route,
    draw: (sheet, bounds) => {
      const city = buildCity(plan, bounds);
      paintParks(sheet, city, LAKE);
      paintCity(sheet, city, plan, LAKE);
      sheet.add(polygon(blob(5, centerX, centerY, 262, 178, 0.05)), { fill: LAKE.park });
      sheet.add(line(route), { stroke: LAKE.road, width: 34 });
      sheet.add(polygon(blob(5, centerX, centerY, 226, 142, 0.05)), { fill: LAKE.shallow });
      sheet.add(polygon(blob(5, centerX, centerY, 200, 120, 0.06)), { fill: LAKE.water });
      const boats: [number, number, number, number][] = [[790, 350, 15, 0.3], [900, 420, 12, -0.6], [880, 330, 10, 1], [760, 430, 11, -0.2]];
      sheet.add(boats.map(([x, y, size, angle]) => boat(x, y, size, angle)).join(""), { fill: LAKE.boat });
      sheet.add(boats.map(([x, y]) => polygon([[x, y - 20], [x + 13, y - 3], [x, y - 3]])).join(""), { fill: LAKE.sail });
    },
  };
}

function canals(): MapDefinition {
  const plan: CityPlan = {
    seed: 44,
    angle: 15,
    blockWidth: 112,
    blockHeight: 92,
    origin: [60, -210],
    roadWidth: 17,
    splits: [2, 3, 3],
    heights: [7, 9, 11, 13],
    kindOf: ({ random }) => (random() < 0.07 ? "park" : "buildings"),
  };
  const grid = createGrid(plan);

  return {
    name: "Canais",
    ground: CANALS.road,
    route: streetRoute(plan, [[5, 6.15], [5, 5], [7, 5], [7, 3], [5, 3], [5, 2], [8, 2], [8, 5], [10, 5], [10, 2.2], [9.2, 2.2]]),
    draw: (sheet, bounds) => {
      const city = buildCity(plan, bounds);
      const { minU, maxU, minV, maxV } = getGridRange(plan, bounds);
      // Uma rua em cada três é um canal; as outras passam por cima dele.
      let water = "";
      let streets = "";
      for (let u = minU; u <= maxU; u++) {
        const street = line([grid(u, minV), grid(u, maxV)]);
        if (isMultiple(u, 3)) water += street;
        else streets += street;
      }
      for (let v = minV; v <= maxV; v++) {
        const street = line([grid(minU, v), grid(maxU, v)]);
        if (isMultiple(v + 5, 3)) water += street;
        else streets += street;
      }
      sheet.add(water, { stroke: CANALS.water, width: 26 });
      sheet.add(streets, { stroke: CANALS.road, width: 15 });
      paintParks(sheet, city, CANALS);
      paintCity(sheet, city, plan, CANALS);
      const boats: Point[] = [[6, 3.4], [6, 1.5], [9, 3.6], [3, 4.4], [9, 0.6], [3, 1.6], [12, 2.6], [12, 5.4], [0, 6.4], [6, 8.5]];
      const angle = ((plan.angle + 90) * Math.PI) / 180;
      sheet.add(boats.map(([u, v]) => boat(...grid(u, v), 15, angle)).join(""), { fill: CANALS.boat });
    },
  };
}

function harbor(): MapDefinition {
  const isPier = (v: number) => isMultiple(v - 2, 3);
  const plan: CityPlan = {
    seed: 95,
    angle: -3,
    blockWidth: 126,
    blockHeight: 104,
    origin: [-50, 90],
    splits: [1, 1, 2],
    heights: [8, 10, 13, 17],
    kindOf: ({ u, v }) => {
      if (u >= 8) return isPier(v) && u < 10 ? "yard" : null;
      if (u >= 6 && isMultiple(v, 2)) return "yard";
      return isMultiple(u * 7 + v * 3, 11) ? "park" : "buildings";
    },
  };
  const grid = createGrid(plan);
  const angle = (plan.angle * Math.PI) / 180;
  const containers = [HARBOR.container0, HARBOR.container1, HARBOR.container2];

  return {
    name: "Porto",
    ground: HARBOR.road,
    route: streetRoute(plan, [[4, 5.05], [4, 2], [6, 2], [6, 5], [7, 5], [7, 1], [8, 1], [8, 3], [10.1, 3]]),
    draw: (sheet, bounds) => {
      const city = buildCity(plan, bounds);
      const { maxU, minV, maxV } = getGridRange(plan, bounds);
      const right = Math.max(maxU, 9);
      const area = (left: number, top: number, end: number, bottom: number) =>
        polygon([grid(left, top), grid(end, top), grid(end, bottom), grid(left, bottom)]);
      sheet.add(area(8.1, minV, right, maxV), { fill: HARBOR.shallow });
      sheet.add(area(8.35, minV, right, maxV), { fill: HARBOR.water });
      let piers = "";
      for (let v = minV; v <= maxV; v++) if (isPier(v)) piers += area(7.9, v - 0.1, 10.25, v + 1.12);
      sheet.add(piers, { fill: HARBOR.road });
      paintParks(sheet, city, HARBOR);
      paintCity(sheet, city, plan, HARBOR, { containers });

      const ships: [number, number, number][] = [[9.3, 1.25, 74], [9.6, 4.5, 60], [9.2, 0.2, 48], [10.6, 4, 34], [11.8, 2.3, 66], [9.5, 7.4, 60]];
      for (const [u, v, size] of ships) {
        const [x, y] = grid(u, v);
        sheet.add(boat(x, y, size, angle), { fill: HARBOR.hull });
        sheet.add(boat(x - 3, y - 4, size * 0.86, angle), { fill: HARBOR.deck });
        for (let index = 0; index < 4; index++) {
          const left = -0.7 + index * 0.27;
          const load: Point[] = [[left, -0.2], [left + 0.2, -0.2], [left + 0.2, 0.2], [left, 0.2]];
          sheet.add(
            polygon(load.map(([px, py]) => [x - 3 + px * size * 0.8, y - 4 + py * size * 0.8 - px * size * 0.04])),
            { fill: containers[index % 3] }
          );
        }
      }
    },
  };
}

/** As cidades à beira da água. */
export const WATER_MAPS = { riverCity, beach, lake, canals, harbor } as const;
