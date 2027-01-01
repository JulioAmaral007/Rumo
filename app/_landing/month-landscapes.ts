import { linePath, type Point } from "@/lib/scenery/geometry";
import { drawSalaryMap, getSalaryMap } from "@/lib/salary-map";
import type { MapLayer } from "@/lib/salary-map/sheet";
import { parseMonthKey } from "@/lib/month";
import type { MonthKey } from "@/types/month";

import { SCENE_BOUNDS } from "./map-stage";

/**
 * As paisagens dos meses, desenhadas no build: cada uma vira duas imagens (`/assets/landing/…`, uma por tema) e o
 * navegador recebe só a imagem e o caminho do salário, sem o código que desenha.
 */
export const ART_THEMES = ["light", "dark"] as const;
type ArtTheme = (typeof ART_THEMES)[number];

/** O que passa por cima do caminho (as bandeirinhas de junho): vai na página, porque o caminho é dela. */
export interface OverlayLayer {
  path: string;
  fill: string;
  stroke: string;
  width: number;
  opacity: number;
}

export interface MonthLandscape {
  month: MonthKey;
  /** O nome do lugar: "Cidade do rio". */
  name: string;
  ground: string;
  route: Point[];
  routePath: string;
  routeLength: number;
  overlay: OverlayLayer[];
}

type Pair = MapLayer["fill"];

const bothThemes = (pair: Pair): string => (pair ? `light-dark(${pair[0]}, ${pair[1]})` : "none");

export function artFile(monthIndex: number, theme: ArtTheme): string {
  return `month-${String(monthIndex + 1).padStart(2, "0")}-${theme}.svg`;
}

const roundPoint = ([x, y]: Point): Point => [Math.round(x * 10) / 10, Math.round(y * 10) / 10];

export function getMonthLandscape(month: MonthKey): MonthLandscape {
  const { monthIndex } = parseMonthKey(month);
  const map = getSalaryMap(monthIndex);
  const { overlay } = drawSalaryMap(monthIndex, SCENE_BOUNDS);
  const route = map.route.map(roundPoint);
  return {
    month,
    name: map.name,
    ground: bothThemes(map.ground),
    route,
    routePath: linePath(route),
    routeLength: map.routeLength,
    overlay: overlay.map((layer) => ({ ...layer, fill: bothThemes(layer.fill), stroke: bothThemes(layer.stroke) })),
  };
}

/** A paisagem de um mês num tema, como arquivo SVG. */
export function renderMonthArt(monthIndex: number, theme: ArtTheme): string {
  const tone = ART_THEMES.indexOf(theme);
  const { minX, minY, maxX, maxY } = SCENE_BOUNDS;
  const box = `${minX} ${minY} ${maxX - minX} ${maxY - minY}`;
  const { ground } = getSalaryMap(monthIndex);
  const paths = drawSalaryMap(monthIndex, SCENE_BOUNDS).layers.map(({ path, fill, stroke, width, opacity }) =>
    [
      `<path d="${path}"`,
      fill ? ` fill="${fill[tone]}"` : ' fill="none"',
      stroke ? ` stroke="${stroke[tone]}" stroke-width="${width}"` : "",
      opacity === 1 ? "" : ` opacity="${opacity}"`,
      "/>",
    ].join("")
  );
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${maxX - minX}" height="${maxY - minY}" viewBox="${box}" stroke-linejoin="round" stroke-linecap="round">`,
    `<rect x="${minX}" y="${minY}" width="${maxX - minX}" height="${maxY - minY}" fill="${ground[tone]}"/>`,
    ...paths,
    "</svg>",
  ].join("");
}
