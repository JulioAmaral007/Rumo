import { circle, densify, isNear, randomAt } from "./geometry";
import { buildCity, createGrid, getGridRange, paintCity, paintParks, streetRoute, type CityPlan } from "./city";
import { FIELDS, GARDENS, METROPOLIS } from "./palettes";
import type { MapDefinition } from "./sheet";

function fields(): MapDefinition {
  const plan: CityPlan = {
    seed: 63,
    angle: -4,
    blockWidth: 172,
    blockHeight: 128,
    origin: [-90, 82],
    roadWidth: 11,
    splits: [1],
    heights: [9],
    treesPerPark: 14,
    kindOf: ({ random }) => {
      if (random() < 0.14) return "park";
      const crop = Math.floor(random() * 5);
      return crop === 0 || crop === 1 || crop === 2 || crop === 3 ? crop : 4;
    },
  };
  const grid = createGrid(plan);
  const route = streetRoute(plan, [[3.3, 4.6], [3.3, 4], [5, 4], [5, 1], [6, 1], [6, 5], [8, 5], [8, 2], [7, 2], [7, 1.4]]);
  const nearRoute = densify(route);

  return {
    name: "Campo",
    ground: FIELDS.road,
    route,
    draw: (sheet, bounds) => {
      const city = buildCity(plan, bounds);
      const { minU, maxU, minV, maxV } = getGridRange(plan, bounds);
      paintParks(sheet, city, FIELDS);
      paintCity(sheet, city, plan, FIELDS, {
        crops: [FIELDS.crop0, FIELDS.crop1, FIELDS.crop2, FIELDS.crop3, FIELDS.crop4],
        furrow: FIELDS.furrow,
      });
      // Árvores na beira das estradas.
      let trees = "";
      for (let v = minV; v <= maxV; v++) {
        for (let u = minU; u <= maxU; u++) {
          const random = randomAt(8, u, v);
          const [x, y] = grid(u + random(), v);
          if (!isNear(nearRoute, x, y, 22)) trees += circle(x, y, 7);
        }
      }
      sheet.add(trees, { fill: FIELDS.tree });
    },
  };
}

function gardens(): MapDefinition {
  const plan: CityPlan = {
    seed: 107,
    angle: -20,
    blockWidth: 134,
    blockHeight: 110,
    origin: [-110, 370],
    splits: [1, 2, 2],
    heights: [5, 7, 9, 12],
    treesPerPark: 24,
    hasFlowers: true,
    kindOf: ({ random }) => (random() < 0.46 ? "park" : "buildings"),
  };

  return {
    name: "Jardins",
    ground: GARDENS.road,
    route: streetRoute(plan, [[4, 4.6], [4, 4], [6, 4], [6, 2], [5, 2], [5, 1], [7, 1], [7, 5], [9, 5], [9, 3], [8, 3], [8, 2.1]]),
    draw: (sheet, bounds) => {
      const city = buildCity(plan, bounds);
      paintParks(sheet, city, GARDENS);
      paintCity(sheet, city, plan, GARDENS, { flowers: [GARDENS.flower0, GARDENS.flower1, GARDENS.flower2] });
    },
  };
}

function metropolis(): MapDefinition {
  const plan: CityPlan = {
    seed: 129,
    angle: -9,
    blockWidth: 118,
    blockHeight: 112,
    origin: [-40, 200],
    isTall: true,
    splits: [1, 2, 2],
    heights: [12, 18, 24, 32, 42, 54],
    kindOf: ({ u, v, random }) =>
      ((u === 7 || u === 8) && (v === 2 || v === 3)) || random() < 0.05 ? "park" : "buildings",
  };

  return {
    name: "Metrópole",
    ground: METROPOLIS.road,
    route: streetRoute(plan, [[4, 4.75], [4, 3], [5, 3], [5, 1], [7, 1], [7, 4], [6, 4], [6, 5], [9, 5], [9, 3], [10, 3], [10, 1.6]]),
    draw: (sheet, bounds) => {
      const city = buildCity(plan, bounds);
      paintParks(sheet, city, METROPOLIS);
      paintCity(sheet, city, plan, METROPOLIS);
    },
  };
}

export const CITY_MAPS = { fields, gardens, metropolis } as const;
