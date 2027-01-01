import { circle, densify, line, polygon, randomAt, sample, type Bounds, type Point } from "./geometry";
import { VILLAGE } from "./palettes";
import type { MapDefinition } from "./sheet";

const CENTER: Point = [850, 372];
/** As ruas em anel: depois da última, seguem com o mesmo passo. */
const RINGS = [62, 142, 222, 302, 390, 480, 575, 675, 780, 890, 1000];
const OUTER_STEP = 112;
const HALF_ROAD = 13;
const SLICE = Math.PI / 12;

const at = (radius: number, angle: number): Point => [
  CENTER[0] + radius * Math.cos(angle),
  CENTER[1] + radius * Math.sin(angle) * 0.86,
];

/** Um pedaço de anel entre dois raios e dois ângulos. */
function sector(inner: number, outer: number, from: number, to: number): Point[] {
  const angles = Array.from({ length: 6 }, (_, index) => from + ((to - from) * index) / 5);
  return [...angles.map((angle) => at(outer, angle)), ...angles.reverse().map((angle) => at(inner, angle))];
}

function getRings(bounds: Bounds): number[] {
  const farthest = Math.max(
    ...[bounds.minX, bounds.maxX].flatMap((x) =>
      [bounds.minY, bounds.maxY].map((y) => Math.hypot(x - CENTER[0], (y - CENTER[1]) / 0.86))
    )
  );
  const rings = [...RINGS];
  while (rings[rings.length - 1] < farthest) rings.push(rings[rings.length - 1] + OUTER_STEP);
  return rings;
}

/** O caminho pelos anéis: arcos numa rua, retas de uma à outra, com as esquinas suavizadas. */
function buildRoute(): Point[] {
  const points: Point[] = [];
  const straight = (from: number, to: number, angle: number) => {
    for (let step = 0; step <= 6; step++) points.push(at(from + ((to - from) * step) / 6, angle));
  };
  const arc = (radius: number, from: number, to: number) => {
    for (let step = 1; step < 24; step++) points.push(at(radius, from + ((to - from) * step) / 24));
  };
  arc(390, 10.4 * SLICE, 14 * SLICE);
  straight(390, 222, 14 * SLICE);
  arc(222, 14 * SLICE, 20 * SLICE);
  straight(222, 142, 20 * SLICE);
  arc(142, 20 * SLICE, 28 * SLICE);
  straight(142, 302, 28 * SLICE);
  arc(302, 28 * SLICE, 23 * SLICE);
  straight(302, 390, 23 * SLICE);
  arc(390, 23 * SLICE, 21.6 * SLICE);

  const dense = densify(points);
  return dense.map((point, index) => {
    if (index === 0 || index === dense.length - 1) return point;
    const near = dense.slice(Math.max(0, index - 2), index + 3);
    return [near.reduce((sum, [x]) => sum + x, 0) / near.length, near.reduce((sum, [, y]) => sum + y, 0) / near.length];
  });
}

const MARGIN = 120;

export function village(): MapDefinition {
  const flags = [VILLAGE.flag0, VILLAGE.flag1, VILLAGE.flag2];

  return {
    name: "Vila de festa",
    ground: VILLAGE.road,
    route: buildRoute(),
    draw: (sheet, bounds) => {
      const rings = getRings(bounds);
      let [parks, blocks, sides, roofs, trees] = ["", "", "", "", ""];
      for (let ring = 0; ring < rings.length - 1; ring++) {
        const count = ring < 2 ? 12 : ring < 5 ? 24 : ring < 10 ? 36 : 60;
        const [inner, outer] = [rings[ring] + HALF_ROAD, rings[ring + 1] - HALF_ROAD];
        const gap = HALF_ROAD / inner;
        for (let slice = 0; slice < count; slice++) {
          const from = (slice / count) * 2 * Math.PI;
          const to = ((slice + 1) / count) * 2 * Math.PI;
          const [x, y] = at((inner + outer) / 2, (from + to) / 2);
          if (x < bounds.minX - MARGIN || x > bounds.maxX + MARGIN || y < bounds.minY - MARGIN || y > bounds.maxY + MARGIN) continue;
          const random = randomAt(71, ring, slice);
          const ground = polygon(sector(inner, outer, from + gap, to - gap));
          if (random() < 0.12) {
            parks += ground;
            for (let index = 0; index < 5; index++) {
              const spot = at(inner + (outer - inner) * (0.2 + random() * 0.6), from + (to - from) * (0.3 + random() * 0.4));
              trees += circle(...spot, 5 + random() * 4);
            }
            continue;
          }
          blocks += ground;
          const houses = ring < 2 ? 2 : 1 + Math.round(random());
          const span = to - from - 2.8 * gap;
          for (let index = 0; index < houses; index++) {
            const start = from + gap * 1.4 + (span * index) / houses;
            const base = sector(inner + 5, outer - 5, start, start + span / houses - 0.012);
            const height = [6, 8, 10, 14][Math.floor(random() * 4)];
            const top = base.map(([px, py]): Point => [px, py - height]);
            roofs += polygon(top);
            base.forEach((corner, cornerIndex) => {
              const next = (cornerIndex + 1) % base.length;
              if (corner[0] !== base[next][0]) sides += polygon([top[cornerIndex], top[next], base[next], corner]);
            });
          }
        }
      }
      sheet.add(parks, { fill: VILLAGE.park, stroke: VILLAGE.park, width: 6 });
      sheet.add(blocks, { fill: VILLAGE.block, stroke: VILLAGE.block, width: 6 });
      sheet.add(sides, { fill: VILLAGE.side });
      sheet.add(roofs, { fill: VILLAGE.roof });
      sheet.add(trees, { fill: VILLAGE.tree });

      const [x, y] = CENTER;
      sheet.add(circle(x, y, 50), { fill: VILLAGE.park });
      sheet.add(polygon([[x - 16, y + 10], [x + 16, y + 10], [x + 7, y - 22], [x, y - 34], [x - 7, y - 22]]), { fill: VILLAGE.flag0 });
      sheet.add(polygon([[x - 8, y + 10], [x + 8, y + 10], [x, y - 16]]), { fill: VILLAGE.flag1 });
    },
    drawOverlay: (sheet) => {
      const top: Point = [CENTER[0], CENTER[1] - 34];
      let strings = "";
      const pennants = ["", "", ""];
      for (let index = 0; index < 6; index++) {
        const [x, y] = at(56, ((index * 2 + 1) * Math.PI) / 6);
        strings += line([top, [x, y - 12]]);
      }
      for (let index = 0; index < 12; index++) {
        const [fromX, fromY] = at(118, (index * Math.PI) / 6);
        const [toX, toY] = at(118, ((index + 1) * Math.PI) / 6);
        const string = sample(
          (t) => [fromX + (toX - fromX) * t, fromY - 14 + (toY - fromY) * t + 12 * Math.sin(t * Math.PI)],
          0,
          1.001,
          0.125
        );
        strings += line(string);
        string.slice(1, -1).forEach(([x, y], position) => {
          pennants[(position + index) % 3] += polygon([[x - 5, y], [x + 5, y], [x + 5, y + 11], [x, y + 7], [x - 5, y + 11]]);
        });
      }
      sheet.add(strings, { stroke: VILLAGE.string, width: 1.5 });
      pennants.forEach((path, index) => sheet.add(path, { fill: flags[index] }));
    },
  };
}
