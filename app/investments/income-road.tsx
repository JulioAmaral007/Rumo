"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { linePath, positionAt } from "@/lib/scenery/geometry";
import { drawIncomeRoad, WIDE_ROAD_MIN, type RoadScene } from "@/lib/scenery/income-road";
import { createLabelPlacer, placeAllLabels, type LabelSide } from "@/lib/scenery/label-placement";
import { MAX_YEARS_TO_GOAL, type FreedomStep } from "@/services/financial-freedom.service";
import { cn } from "@/lib/utils";

import { formatWholeReais } from "./asset-format";
import { formatDuration, formatTime } from "./freedom-time";
import { Compass, PlaceLabel, SceneLayers } from "./map-drawing";

const NO_REPEAT = 9999;
const PIN_RADIUS = 16;
/** A primeira conta não pode ficar embaixo da bússola. */
const FIRST_PIN = 46;
/** A altura de um nome: duas contas quase juntas não se cobrem, nem os nomes delas. */
const PIN_GAP = 56;
/** O nome mais comprido que isto é cortado: a lista embaixo o mostra inteiro. */
const MAX_LABEL = 170;
const SIDES: readonly LabelSide[] = ["right", "left", "above", "below", "below-right", "below-left", "above-right", "above-left"];

interface Stop {
  step: FreedomStep;
  /** Onde na estrada, em pixels. */
  walked: number;
  detail: string;
}

/** Cada conta ainda não paga no ponto do seu prazo: a estrada inteira são 80 anos. */
function getStops(steps: readonly FreedomStep[], road: RoadScene): Stop[] {
  const perMonth = road.length / (MAX_YEARS_TO_GOAL * 12);
  let previous = FIRST_PIN - PIN_GAP;
  return steps.flatMap((step) => {
    if (step.time.kind !== "months") return [];
    const walked = Math.min(Math.max(step.time.months * perMonth, previous + PIN_GAP), road.length);
    previous = walked;
    return [{ step, walked, detail: formatDuration(step.time.months) }];
  });
}

function buildMarkers(steps: readonly FreedomStep[], road: RoadScene) {
  const isWide = road.width >= WIDE_ROAD_MIN;
  const start = positionAt(road.road, 0);
  const stops = getStops(steps, road);
  const last = steps.at(-1);
  const goalStop = last && stops.at(-1)?.step.id === last.id ? stops.at(-1) : undefined;
  const goalWalked = goalStop?.walked ?? (last?.time.kind === "reached" ? 0 : road.length);
  const goal = positionAt(road.road, goalWalked);
  const pins = stops.filter((stop) => stop !== goalStop).map((stop) => ({ ...stop, ...positionAt(road.road, stop.walked) }));

  const box = (x: number, y: number, half: number) => ({ x: x - half, y: y - half, width: half * 2, height: half * 2 });
  const bounds = { x: 6, y: 6, width: road.width - 12, height: road.height - 12 };
  const taken = [
    box(start.x, start.y, 27),
    { x: goal.x - 24, y: goal.y - 54, width: 48, height: 58 },
    ...pins.map((pin) => box(pin.x, pin.y, PIN_RADIUS)),
  ];
  const place = createLabelPlacer(bounds, taken, road.dense);
  // O destino e o ponto de partida escolhem primeiro: são os que não podem faltar.
  const goalDetail = last ? formatTime(last.time) : "";
  const goalTitle = last?.isGoal ? `${formatWholeReais(last.monthly)} por mês` : "Renda paga tudo";
  const goalLabel = place({ x: goal.x, y: goal.y - 26, width: Math.max(134, goalTitle.length * 7.8 + 28, goalDetail.length * 9 + 28), height: 58, gap: 30, sides: ["left", "right", "above", "below"] });
  const startLabel = place({ x: start.x, y: start.y, width: 62, height: 34, gap: 28, sides: isWide ? ["below", "left", "right"] : ["below", "right", "above"] });
  const boxes = placeAllLabels(
    pins.map((pin) => {
      const width = Math.ceil(Math.max(pin.step.name.length * 7.8, pin.detail.length * 7) + 28);
      return { x: pin.x, y: pin.y, width: Math.min(width, MAX_LABEL), height: 50, gap: PIN_RADIUS + 7, sides: SIDES };
    }),
    { bounds, taken: [...taken, goalLabel, startLabel], line: road.dense }
  );
  const labels = pins.map((pin, index) => ({ ...pin, box: boxes[index] }));
  return { start, goal, goalWalked, goalLabel, goalTitle, goalDetail, startLabel, labels };
}

/** Uma marca por ano, só no trecho até a meta. */
function getYearDots(road: RoadScene, until: number) {
  const perYear = road.length / MAX_YEARS_TO_GOAL;
  return Array.from({ length: Math.max(Math.ceil(until / perYear) - 1, 0) }, (_, index) => positionAt(road.road, (index + 1) * perYear));
}

function RoadMap({ steps, width }: { steps: readonly FreedomStep[]; width: number }) {
  const road = useMemo(() => drawIncomeRoad(width), [width]);
  const markers = useMemo(() => buildMarkers(steps, road), [steps, road]);
  const dots = useMemo(() => getYearDots(road, markers.goalWalked), [road, markers.goalWalked]);
  const { start, goal, goalWalked, goalLabel, goalTitle, goalDetail, startLabel, labels } = markers;
  return (
    <div className="relative animate-fade overflow-hidden bg-(--scene-meadow)" style={{ height: road.height }}>
      <svg aria-hidden className="scene absolute inset-0 h-full w-full">
        <SceneLayers layers={road.layers} />
        <path
          d={linePath(road.road)}
          strokeWidth={14}
          strokeDasharray={`${goalWalked.toFixed(1)} ${NO_REPEAT}`}
          className="transition-[stroke-dasharray] duration-700"
          style={{ fill: "none", stroke: "var(--scene-ahead)" }}
        />
        {dots.map(({ x, y }, index) => (
          <circle key={index} cx={x} cy={y} r={2.6} style={{ fill: "var(--scene-halo)" }} />
        ))}
        {labels.map(({ step, x, y }) => (
          <circle key={step.id} cx={x} cy={y} r={PIN_RADIUS - 1.5} strokeWidth={3} style={{ fill: "var(--surface)", stroke: "var(--ink)" }} />
        ))}
        <g transform={`translate(${goal.x.toFixed(1)} ${goal.y.toFixed(1)})`}>
          <path d="M0,-1C0,-1 19,-19 19,-32A19,19 0 0 0 -19,-32C-19,-19 0,-1 0,-1Z" strokeWidth={3} style={{ fill: "var(--lime)", stroke: "var(--scene-compass)" }} />
          <path d="M-6,-22V-41H8L4,-36L8,-31H-6" strokeWidth={2} style={{ fill: "var(--scene-compass)", stroke: "var(--scene-compass)" }} />
        </g>
        <Compass x={start.x} y={start.y} />
      </svg>

      {/* A lista embaixo diz o mesmo, em texto: aqui é só o desenho. */}
      <div aria-hidden>
        <span
          className="absolute rounded-[14px] bg-surface px-3 py-1.5 text-[14px] font-medium text-ink shadow-[var(--scene-label-shadow)]"
          style={{ left: startLabel.x, top: startLabel.y }}
        >
          Hoje
        </span>
        {labels.map(({ step, detail, box }) => (
          <span key={step.id} className="absolute" style={{ left: box.x, top: box.y, maxWidth: MAX_LABEL }}>
            <PlaceLabel name={step.name} detail={detail} className="overflow-hidden text-ellipsis" />
          </span>
        ))}
        <span
          className={cn("absolute flex flex-col rounded-[16px] px-3.5 py-2 text-[14px] leading-[1.3] whitespace-nowrap", "bg-(--scene-compass) text-(--scene-on-compass) shadow-[var(--scene-label-shadow)]")}
          style={{ left: goalLabel.x, top: goalLabel.y }}
        >
          {goalTitle}
          <strong className="text-[17px] font-bold tracking-[-0.02em] text-lime">{goalDetail}</strong>
        </span>
      </div>
    </div>
  );
}

/** A estrada até viver de renda, na largura que o card tem. */
export function IncomeRoad({ steps }: { steps: readonly FreedomStep[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // A altura é a do cenário de cada largura (560 deitado, 780 em pé), para nada pular quando ele aparece.
  return (
    <div ref={ref} className="min-h-[780px] bg-(--scene-meadow) @min-[960px]:min-h-[560px]">
      {width > 0 && <RoadMap steps={steps} width={width} />}
    </div>
  );
}
