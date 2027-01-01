import type { Bounds, Point } from "./geometry";
import type { ColorPair } from "./palettes";

/** Todas as formas de uma cor, num caminho só: o mapa inteiro sai em poucas dezenas de elementos. */
export interface MapLayer {
  path: string;
  fill: ColorPair | null;
  stroke: ColorPair | null;
  width: number;
  opacity: number;
}

type LayerPaint = Partial<Omit<MapLayer, "path">>;

export interface Sheet {
  layers: MapLayer[];
  /** Pinta por cima do que já está na folha; um caminho vazio não entra. */
  add: (path: string, paint: LayerPaint) => void;
}

export function createSheet(): Sheet {
  const layers: MapLayer[] = [];
  return {
    layers,
    add: (path, { fill = null, stroke = null, width = 0, opacity = 1 }) => {
      if (path) layers.push({ path, fill, stroke, width, opacity });
    },
  };
}

/** Um dos 12 mapas: o caminho do salário e a paisagem em volta. */
export interface MapDefinition {
  name: string;
  /** A cor do chão, por baixo de tudo. */
  ground: ColorPair;
  route: Point[];
  /** Desenha a paisagem que cabe em `bounds`. */
  draw: (sheet: Sheet, bounds: Bounds) => void;
  /** O que passa por cima da rota (as bandeirinhas de junho). */
  drawOverlay?: (sheet: Sheet) => void;
}
