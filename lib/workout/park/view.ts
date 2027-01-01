/** Como o parque cabe na janela do mapa: a escala, a posição e o lado em que o nome de cada parada fica. Puro. */
import { densify, type Bounds, type Point } from "./geometry";
import type { Park } from "./scenes";

/** O mapa medido na tela, em px. A janela é a parte livre de cards, onde o percurso tem que aparecer. */
export interface MapFrame {
  width: number;
  height: number;
  window: Bounds;
  /** O canto com a marca e o mês: ali não nascem árvores, para o texto se ler. */
  heading: Bounds;
}

/** Do plano do parque para a tela: `x · scale + left`. */
export interface ParkView {
  scale: number;
  left: number;
  top: number;
  /** O percurso é mais largo que a janela: o mapa anda para seguir a parada. */
  isPanning: boolean;
  /** Tudo o que pode aparecer na tela, no plano do parque. */
  visible: Bounds;
  quiet: Bounds;
}

const MIN_SCALE = 0.62;
const MAX_SCALE = 1.3;
/** A folga em volta do percurso, para as paradas, os nomes e a bandeira. */
const PADDING = { x: 56, top: 62, bottom: 46 } as const;
/** As árvores são sorteadas até um múltiplo disto: um card que cresce um pouco não as refaz. */
const BOUNDS_STEP = 200;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function fitPark({ bounds }: Park, frame: MapFrame, focus: Point): ParkView {
  const { window: area, heading } = frame;
  const width = area.right - area.left;
  const height = area.bottom - area.top;
  const routeWidth = bounds.right - bounds.left;
  const routeHeight = bounds.bottom - bounds.top;
  const scale = clamp(
    Math.min((width - 2 * PADDING.x) / routeWidth, (height - PADDING.top - PADDING.bottom) / routeHeight),
    MIN_SCALE,
    MAX_SCALE
  );

  const isPanning = routeWidth * scale + 2 * PADDING.x > width + 1;
  const centred = (area.left + area.right) / 2 - ((bounds.left + bounds.right) / 2) * scale;
  // Até onde o mapa anda: as pontas do percurso não passam da folga.
  const farLeft = area.right - PADDING.x - bounds.right * scale;
  const farRight = area.left + PADDING.x - bounds.left * scale;
  const left = isPanning ? clamp((area.left + area.right) / 2 - focus[0] * scale, farLeft, farRight) : centred;
  const top =
    (area.top + PADDING.top + area.bottom - PADDING.bottom) / 2 - ((bounds.top + bounds.bottom) / 2) * scale;

  const down = (value: number) => Math.floor(value / BOUNDS_STEP) * BOUNDS_STEP;
  const up = (value: number) => Math.ceil(value / BOUNDS_STEP) * BOUNDS_STEP;
  return {
    scale,
    left,
    top,
    isPanning,
    visible: {
      left: down((0 - (isPanning ? farRight : centred)) / scale),
      right: up((frame.width - (isPanning ? farLeft : centred)) / scale),
      top: down((0 - top) / scale),
      bottom: up((frame.height - top) / scale),
    },
    quiet: {
      // Com o mapa andando, o canto do título passa por qualquer lugar da largura.
      left: isPanning ? -Infinity : (heading.left - left) / scale,
      right: isPanning ? Infinity : (heading.right - left) / scale,
      top: -Infinity,
      bottom: (heading.bottom - top) / scale,
    },
  };
}

export type LabelSide = "right" | "left" | "above" | "below" | "below-right" | "below-left" | "above-right" | "above-left";

const SIDES: readonly LabelSide[] = [
  "right",
  "left",
  "above",
  "below",
  "below-right",
  "below-left",
  "above-right",
  "above-left",
];

type Box = readonly [x: number, y: number, width: number, height: number];

/** O tamanho aproximado do nome na tela (a letra tem 14px) e a distância dele ao centro da parada. */
const LABEL = { charWidth: 7.6, padding: 28, height: 34, gap: 27 } as const;
const STOP_RADIUS = 19;

function boxAt(side: LabelSide, x: number, y: number, width: number): Box {
  const { height, gap } = LABEL;
  switch (side) {
    case "right":
      return [x + gap, y - height / 2, width, height];
    case "left":
      return [x - gap - width, y - height / 2, width, height];
    case "above":
      return [x - width / 2, y - gap - height, width, height];
    case "below":
      return [x - width / 2, y + gap, width, height];
    case "below-right":
      return [x - 14, y + gap, width, height];
    case "below-left":
      return [x - width + 14, y + gap, width, height];
    case "above-right":
      return [x - 14, y - gap - height, width, height];
    case "above-left":
      return [x - width + 14, y - gap - height, width, height];
  }
}

function overlap(a: Box, b: Box): number {
  const width = Math.min(a[0] + a[2] + 5, b[0] + b[2]) - Math.max(a[0] - 5, b[0]);
  const height = Math.min(a[1] + a[3] + 5, b[1] + b[3]) - Math.max(a[1] - 5, b[1]);
  return width > 0 && height > 0 ? 120 + width * height * 0.4 : 0;
}

/**
 * O lado de cada nome: o que menos cobre o percurso, as outras paradas e os outros nomes, sem sair da janela do mapa.
 * Duas passadas, porque o primeiro nome ainda não sabe onde os outros vão ficar.
 */
export function placeLabels(
  stops: readonly { label: string; x: number; y: number }[],
  { route }: Park,
  view: ParkView,
  frame: MapFrame
): LabelSide[] {
  const toScreen = ([x, y]: Point): Point => [x * view.scale + view.left, y * view.scale + view.top];
  const line = densify(route).map(toScreen);
  const [flagX, flagY] = toScreen(route[route.length - 1]);
  const centres = stops.map(({ x, y }) => toScreen([x, y]));
  const fixed: Box[] = [
    [flagX - 24, flagY - 54, 48, 56],
    ...centres.map(([x, y]): Box => [x - STOP_RADIUS, y - STOP_RADIUS, STOP_RADIUS * 2, STOP_RADIUS * 2]),
  ];
  const area = frame.window;
  const chosen: { side: LabelSide; box: Box | null }[] = stops.map(() => ({ side: "right", box: null }));

  for (let pass = 0; pass < 2; pass++) {
    stops.forEach(({ label }, index) => {
      const width = label.length * LABEL.charWidth + LABEL.padding;
      const others = chosen.flatMap(({ box }, other) => (box && other !== index ? [box] : []));
      let bestCost = Infinity;
      SIDES.forEach((side, order) => {
        const box = boxAt(side, centres[index][0], centres[index][1], width);
        const [x, y, w, h] = box;
        let cost = order * 6;
        for (const [px, py] of line) if (px > x - 9 && px < x + w + 9 && py > y - 9 && py < y + h + 9) cost += 26;
        for (const other of [...fixed, ...others]) cost += overlap(box, other);
        // Num mapa que anda, as laterais mudam: só a altura limita.
        const isOutside = y < area.top || y + h > area.bottom || (!view.isPanning && (x < area.left || x + w > area.right));
        if (isOutside) cost += 4000;
        if (cost < bestCost) {
          bestCost = cost;
          chosen[index] = { side, box };
        }
      });
    });
  }
  return chosen.map(({ side }) => side);
}
