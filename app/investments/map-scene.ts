/** Junta as medidas da tela, as ilhas e os desenhos de `lib/scenery` no mapa que vai à tela. */
import {
  drawBoats,
  drawCornerMainland,
  drawIsland,
  drawSea,
  drawShoreMainland,
  type IslandDrawing,
  type Mainland,
} from "@/lib/scenery/archipelago";
import { layoutArchipelago, type ArchipelagoLayout, type PlacedIsland } from "@/lib/scenery/archipelago-layout";
import { densify, isInside, type Point, type Rect } from "@/lib/scenery/geometry";
import { placeAllLabels, type LabelRequest, type LabelSide } from "@/lib/scenery/label-placement";
import { findRoute } from "@/lib/scenery/sea-route";
import type { SceneLayer } from "@/lib/scenery/shapes";
import { formatCurrencyBRL } from "@/lib/utils";
import type { Island, IslandId } from "@/types/investment-map";

import { formatShareExact } from "./asset-format";
import { ISLAND_INFO } from "./island-info";
import type { MapFrame } from "./use-map-frame";

/** Abaixo desta largura de mar livre, tudo encolhe: nomes curtos, folgas menores, barco menor. */
const COMPACT_WIDTH = 640;
/** Abaixo desta, o nome leva só a porcentagem: com o valor junto, um nome cobria a ilha do lado. */
const VALUES_WIDTH = 1000;
/** A partir de quantos pedaços os menores de uma ilha viram um só. */
const MAX_PARTS = 9;
/** Com os cards ao lado do mar, a cidade fica no canto; com eles embaixo, ela é o chão deles. */
const isSideBySide = ({ sea, panel }: MapFrame) => panel.x + panel.width <= sea.x;

/** A altura do nome de uma ilha, em duas linhas. */
const getLabelHeight = (isCompact: boolean) => (isCompact ? 40 : 52);
/** Os prédios passam da terra para cima: o nome de outra ilha não pode cobri-los. */
const BUILT_ISLANDS: readonly IslandId[] = ["stock", "fii", "international", "crypto"];

export interface MapGround {
  isCompact: boolean;
  /** Os cards ao lado do mar (tela larga) ou embaixo dele. */
  isBeside: boolean;
  mainland: Mainland;
  /** O que as ilhas e os nomes não podem cobrir. */
  blocked: Rect[];
}

export function buildGround(frame: MapFrame): MapGround {
  const { sea, stats, panel, picker, width, height } = frame;
  const isCompact = sea.width < COMPACT_WIDTH;
  const isBeside = isSideBySide(frame);
  const mainland = isBeside
    ? drawCornerMainland(panel.x, stats.y + stats.height + 48)
    : drawShoreMainland(width, height, sea.y + sea.height);
  const [portX, portY] = mainland.port;
  const reach = isCompact ? 26 : 56;
  const harbor: Rect = { x: 0, y: portY - reach, width: portX + reach, height: height - portY + reach };
  return { isCompact, isBeside, mainland, blocked: [picker, harbor] };
}

export function placeIslands(
  islands: readonly Island[],
  { sea }: MapFrame,
  { blocked, isCompact, isBeside }: MapGround,
  previous?: ArchipelagoLayout<IslandId>
): ArchipelagoLayout<IslandId> {
  // As ilhas deixam uma faixa embaixo para os nomes das últimas; com mar de sobra, eles cabem dos lados.
  const strand = isBeside && sea.width >= VALUES_WIDTH ? 28 : getLabelHeight(isCompact) + 18;
  return layoutArchipelago({
    islands: islands.map(({ id, assets }) => {
      const kept = assets.length > MAX_PARTS ? assets.slice(0, MAX_PARTS - 1) : assets;
      const rest = assets.slice(kept.length).reduce((sum, asset) => sum + asset.value, 0);
      return { id, parts: rest > 0 ? [...kept, { id: "rest", value: rest }] : kept };
    }),
    free: { x: sea.x + 8, y: sea.y + 8, width: sea.width - 16, height: sea.height - strand },
    blocked: blocked.map(({ x, y, width, height }) => ({ x: x - 12, y: y - 12, width: width + 24, height: height + (isCompact ? 24 : 40) })),
    gap: isCompact ? 18 : 42,
    previous,
  });
}

export interface IslandLabel {
  id: IslandId;
  name: string;
  detail: string;
  box: Rect;
}

export interface MapScene {
  sea: SceneLayer[];
  islands: IslandDrawing[];
  boats: SceneLayer[];
  labels: IslandLabel[];
  route: Point[];
}

/** Do porto até a beira da ilha: a rota para antes da praia. */
function routeTo(target: PlacedIsland<IslandId>, layout: ArchipelagoLayout<IslandId>, frame: MapFrame, ground: MapGround): Point[] {
  const berth = ground.isCompact ? 14 : 26;
  const route = findRoute({
    from: ground.mainland.port,
    to: [target.x, target.y],
    // Passa também por baixo dos cards: o mar não acaba neles.
    bounds: {
      x: Math.min(ground.mainland.port[0], frame.sea.x) - 6,
      y: frame.sea.y - 30,
      width: frame.width - Math.min(ground.mainland.port[0], frame.sea.x) - 6,
      height: Math.max(frame.sea.y + frame.sea.height, ground.mainland.port[1]) - frame.sea.y + 60,
    },
    clearance: berth,
    obstacles: layout.islands
      .filter((island) => island.id !== target.id)
      .flatMap((island) => island.parts.map((part) => ({ x: part.x, y: part.y, radius: part.radius * 1.07 }))),
  });
  const end = route.findIndex(([x, y]) =>
    target.parts.some((part) => Math.hypot(part.x - x, part.y - y) < part.radius * 1.12 + berth)
  );
  return end > 1 ? route.slice(0, end) : route;
}

const SIDES: readonly LabelSide[] = ["right", "below", "left", "above", "below-right", "below-left", "above-right", "above-left"];

/** O tamanho do nome e de que lados da ilha ele pode ficar. */
function getLabelRequest(placed: PlacedIsland<IslandId>, name: string, detail: string, isCompact: boolean): LabelRequest {
  const width = isCompact
    ? Math.ceil(Math.max(name.length * 7.2, detail.length * 6.8) + 20)
    : Math.ceil(Math.max(name.length * 8.3, detail.length * 7.1) + 28);
  const height = getLabelHeight(isCompact);
  // Numa ilha grande, o nome fica sobre a própria terra.
  if (placed.parts.length === 1 && placed.radius > (isCompact ? 48 : 95)) {
    return { x: placed.x, y: placed.y + placed.radius * 0.5, width, height, gap: 0, sides: ["below"] };
  }
  // Numa ilha de vários pedaços, o nome encosta no maior deles, e não no vão em volta do grupo.
  const { x, y, radius } = placed.parts.reduce((largest, part) => (part.radius > largest.radius ? part : largest), placed.parts[0] ?? placed);
  return { x, y, width, height, gap: radius * 1.08 + (isCompact ? 4 : 9), sides: SIDES };
}

function placeLabels(islands: readonly Island[], layout: ArchipelagoLayout<IslandId>, route: Point[], frame: MapFrame, ground: MapGround): IslandLabel[] {
  const { isCompact, blocked } = ground;
  const { sea } = frame;
  // Só o pedaço da rota na tela, e as terras uma a uma: entre dois pedaços de uma ilha cabe um nome.
  const lands = layout.islands.flatMap((island) =>
    island.parts.map((part): Rect => {
      const roofs = BUILT_ISLANDS.includes(island.id) ? part.radius * 0.35 : 0;
      return { x: part.x - part.radius, y: part.y - part.radius - roofs, width: part.radius * 2, height: part.radius * 2 + roofs };
    })
  );
  // As grandes primeiro: o nome delas vai por cima da própria terra, e os outros desviam.
  const drafts = [...layout.islands]
    .sort((a, b) => b.radius - a.radius)
    .flatMap((placed) => {
      const island = islands.find((item) => item.id === placed.id);
      if (!island) return [];
      const name = ISLAND_INFO[island.id].short;
      const share = formatShareExact(island.share);
      const detail = sea.width < VALUES_WIDTH ? share : `${formatCurrencyBRL(island.value)}, ${share}`;
      return [{ id: island.id, name, detail, request: getLabelRequest(placed, name, detail, isCompact) }];
    });
  const boxes = placeAllLabels(
    drafts.map((draft) => draft.request),
    { bounds: sea, taken: [...blocked, ...lands], line: densify(route) }
  );
  return drafts.map(({ id, name, detail }, index) => ({ id, name, detail, box: boxes[index] }));
}

const contains = (rect: Rect, x: number, y: number, margin: number) =>
  x > rect.x - margin && x < rect.x + rect.width + margin && y > rect.y - margin && y < rect.y + rect.height + margin;

export function buildScene(
  islands: readonly Island[],
  layout: ArchipelagoLayout<IslandId>,
  target: IslandId | null,
  frame: MapFrame,
  ground: MapGround
): MapScene {
  const drawings = layout.islands.map(drawIsland);
  const destination = layout.islands.find((island) => island.id === target);
  const route = destination ? routeTo(destination, layout, frame, ground) : [];
  const labels = placeLabels(islands, layout, route, frame, ground);
  const covered = [frame.heading, frame.picker, frame.panel, frame.stats, ...labels.map((label) => label.box)];
  const bottom = ground.mainland.port[1] + 60;

  return {
    sea: drawSea({ width: frame.width, height: frame.height, islands: drawings, placed: layout.islands, isCompact: ground.isCompact }),
    islands: drawings,
    boats: drawBoats(frame.width, frame.heading.y + frame.heading.height + 20, bottom, (x, y) => {
      const isTaken =
        covered.some((rect) => contains(rect, x, y, 24)) ||
        layout.islands.some((island) => Math.hypot(island.x - x, island.y - y) < island.radius * 1.15 + 34) ||
        route.some(([px, py]) => Math.hypot(px - x, py - y) < 34);
      return !isTaken && !isInside(ground.mainland.outline, x, y) && !contains({ x: 0, y: ground.mainland.port[1] - 90, width: ground.mainland.port[0] + 40, height: frame.height }, x, y, 0);
    }),
    labels,
    route,
  };
}
