"use client";

import { useMemo, type RefObject } from "react";
import { Check } from "lucide-react";

import { useTweenedNumber } from "@/components/ui/use-tweened-number";
import { cn } from "@/lib/utils";
import { getPointAt, toLine } from "@/lib/workout/park/geometry";
import { getPark, type Park } from "@/lib/workout/park/scenes";
import { fitPark, placeLabels, type LabelSide, type MapFrame, type ParkView } from "@/lib/workout/park/view";
import type { SessionId } from "@/lib/workout/plan";

import { ParkScenery } from "./park-scenery";

/** Um exercício no percurso: quantas séries ele tem e quantas já foram. */
export interface ParkStop {
  id: string;
  name: string;
  sets: number;
  done: number;
}

const ROUTE = { edge: 24, line: 14, dot: 3.4 } as const;
/** Um traço que não volta a aparecer depois do primeiro. */
const NO_REPEAT = 9999;

const LABEL_SIDES: Record<LabelSide, string> = {
  right: "left-[calc(100%+8px)] top-1/2 -translate-y-1/2",
  left: "right-[calc(100%+8px)] top-1/2 -translate-y-1/2",
  above: "bottom-[calc(100%+8px)] left-1/2 -translate-x-1/2",
  below: "top-[calc(100%+8px)] left-1/2 -translate-x-1/2",
  "below-right": "top-[calc(100%+8px)] left-1",
  "below-left": "top-[calc(100%+8px)] right-1",
  "above-right": "bottom-[calc(100%+8px)] left-1",
  "above-left": "bottom-[calc(100%+8px)] right-1",
};

/** O nome curto, para caber no mapa: "Supino inclinado com halteres" vira "Supino inclinado". */
const shortenName = (name: string) => name.replace(/ (\(|ou |com ).*$/, "");

interface PlacedStop extends ParkStop {
  label: string;
  /** Onde o trecho do exercício começa no percurso. */
  start: number;
  x: number;
  y: number;
}

/** Cada série vale o mesmo pedaço do percurso; a parada fica no meio do trecho do exercício. */
function placeStops(park: Park, stops: readonly ParkStop[]): { placed: PlacedStop[]; perSet: number } {
  const planned = stops.reduce((sum, stop) => sum + stop.sets, 0);
  const perSet = park.length / Math.max(1, planned);
  let walked = 0;
  const placed = stops.map((stop) => {
    const start = walked;
    walked += stop.sets * perSet;
    const { x, y } = getPointAt(park.route, (start + walked) / 2);
    return { ...stop, label: shortenName(stop.name), start, x, y };
  });
  return { placed, perSet };
}

/** A seta de quem treina: anda até a série nova em vez de saltar. */
function Runner({ park, distance }: { park: Park; distance: number }) {
  const shown = useTweenedNumber(distance);
  const { x, y, heading } = getPointAt(park.route, Math.min(shown, park.length - 1));
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
      <circle
        r={24}
        className="origin-center animate-ping [animation-duration:2.4s] [transform-box:fill-box] motion-reduce:hidden"
        style={{ fill: "var(--park-route)" }}
      />
      <g transform={`rotate(${heading.toFixed(1)}) scale(.86)`}>
        <circle r={23} strokeWidth={4} style={{ fill: "var(--on-lime)", stroke: "var(--park-line)" }} />
        <path d="M0,-14L10,11L0,5L-10,11Z" style={{ fill: "var(--lime)" }} />
      </g>
    </g>
  );
}

interface LayerProps {
  view: ParkView;
  children: React.ReactNode;
}

/** Um SVG do tamanho de quem o contém, com o plano do parque no lugar. O mapa que anda desliza até a parada. */
function ParkPlane({ view, children }: LayerProps) {
  return (
    <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
      <g
        className={cn(view.isPanning && "transition-transform duration-700")}
        style={{ transform: `translate(${view.left}px, ${view.top}px) scale(${view.scale})` }}
      >
        {children}
      </g>
    </svg>
  );
}

interface ParkMapProps {
  session: SessionId;
  stops: readonly ParkStop[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  frame: MapFrame | null;
  backdropRef: RefObject<HTMLDivElement | null>;
  windowRef: RefObject<HTMLDivElement | null>;
  /** A parte livre de cards: as paradas ficam nela. */
  windowClassName?: string;
}

/**
 * O percurso do treino no parque da ficha: cada parada é um exercício, cada ponto claro é uma série, e a seta anda a
 * cada série anotada. O desenho é o fundo da página, de uma borda à outra e atrás do cabeçalho, e se desfaz logo
 * acima dos cards; as paradas, que se tocam, ficam por cima, na parte livre.
 */
export function ParkMap({
  session,
  stops,
  selectedId,
  onSelect,
  frame,
  backdropRef,
  windowRef,
  windowClassName,
}: ParkMapProps) {
  const park = getPark(session);
  const { placed, perSet } = useMemo(() => placeStops(park, stops), [park, stops]);
  const selected = placed.find((stop) => stop.id === selectedId) ?? placed[0];
  const distance = selected ? selected.start + Math.min(selected.done, selected.sets) * perSet : 0;

  // Entre a seta e a parada escolhida: é onde o mapa que anda se centra.
  const runner = getPointAt(park.route, distance);
  const focusX = selected ? (runner.x + selected.x) / 2 : runner.x;
  const focusY = selected ? (runner.y + selected.y) / 2 : runner.y;
  const view = useMemo(() => (frame ? fitPark(park, frame, [focusX, focusY]) : null), [park, frame, focusX, focusY]);
  const sides = useMemo(
    () => (view && frame ? placeLabels(placed, park, view, frame) : null),
    [placed, park, view, frame]
  );
  // O canto do título anda junto com o mapa: só o que muda o desenho entra na chave.
  const quietLeft = Math.round(view?.quiet.left ?? 0);
  const quietRight = Math.round(view?.quiet.right ?? 0);
  const quietBottom = Math.round(view?.quiet.bottom ?? 0);
  const quiet = useMemo(
    () => ({ left: quietLeft, right: quietRight, top: -Infinity, bottom: quietBottom }),
    [quietLeft, quietRight, quietBottom]
  );

  const line = useMemo(() => toLine(park.route), [park]);
  const planned = Math.round(park.length / perSet);
  const dots = useMemo(
    () => Array.from({ length: Math.max(0, planned - 1) }, (_, index) => getPointAt(park.route, (index + 1) * perSet)),
    [park, planned, perSet]
  );
  const [flagX, flagY] = park.route[park.route.length - 1];

  return (
    <>
      <div
        ref={backdropRef}
        aria-hidden
        // Sobe além do alto da página (o que passa não rola): o cabeçalho e o mês ficam sobre o mapa em qualquer largura.
        className="absolute -top-72 -bottom-10 left-1/2 -z-10 w-screen -translate-x-1/2 overflow-hidden bg-park-ground [mask-image:linear-gradient(to_bottom,black_calc(100%-6rem),transparent)]"
      >
        {view && (
          <div key={session} className="absolute inset-0 animate-fade">
            <ParkPlane view={view}>
              <ParkScenery session={session} {...view.visible} quiet={quiet} />
              <g fill="none" strokeLinejoin="round">
                <path d={line} strokeLinecap="round" strokeWidth={ROUTE.edge} style={{ stroke: "var(--park-route-edge)" }} />
                <path d={line} strokeLinecap="round" strokeWidth={ROUTE.line} style={{ stroke: "var(--park-route)" }} />
                {placed.map((stop) => (
                  <path
                    key={stop.id}
                    d={line}
                    strokeWidth={ROUTE.line}
                    strokeDasharray={`0 ${stop.start.toFixed(1)} ${(stop.done * perSet).toFixed(1)} ${NO_REPEAT}`}
                    className="transition-[stroke-dasharray] duration-[550ms]"
                    style={{ stroke: "var(--park-route-done)" }}
                  />
                ))}
              </g>
              {/* A ponta redonda do começo, que o traço cortado não tem. */}
              {placed[0]?.done > 0 && (
                <circle cx={park.route[0][0]} cy={park.route[0][1]} r={ROUTE.line / 2} style={{ fill: "var(--park-route-done)" }} />
              )}
              {dots.map(({ x, y }, index) => (
                <circle key={index} cx={x} cy={y} r={ROUTE.dot} style={{ fill: "var(--park-route-edge)" }} />
              ))}
            </ParkPlane>
          </div>
        )}
      </div>

      <div ref={windowRef} className={cn("relative", windowClassName)}>
        {view && frame && sides && (
          <div
            key={session}
            className="absolute h-0 w-0 animate-fade"
            // Daqui para baixo as medidas são as do fundo, o mesmo plano do desenho.
            style={{ left: -frame.window.left, top: -frame.window.top }}
          >
            <div
              className={cn("absolute", view.isPanning && "transition-transform duration-700")}
              style={{ transform: `translate(${view.left}px, ${view.top}px)` }}
            >
              <svg
                aria-hidden
                width="44"
                height="52"
                viewBox="0 0 44 52"
                className="pointer-events-none absolute max-w-none"
                style={{ left: flagX * view.scale - 22, top: flagY * view.scale - 52 }}
              >
                <path
                  d="M22 51C22 51 41 33 41 20A19 19 0 0 0 3 20C3 33 22 51 22 51Z"
                  strokeWidth="3"
                  style={{ fill: "var(--lime)", stroke: "var(--on-lime)" }}
                />
                <path
                  d="M16 30V11h14l-4 5 4 5H16"
                  strokeWidth="2"
                  strokeLinejoin="round"
                  style={{ fill: "var(--on-lime)", stroke: "var(--on-lime)" }}
                />
              </svg>
              <ol className="contents">
                {placed.map((stop, index) => (
                  <li key={stop.id} className="contents">
                    <StopPin
                      stop={stop}
                      position={index + 1}
                      side={sides[index]}
                      scale={view.scale}
                      isSelected={stop.id === selected?.id}
                      onSelect={onSelect}
                    />
                  </li>
                ))}
              </ol>
            </div>
            <div className="pointer-events-none absolute z-[4]" style={{ width: frame.width, height: frame.height }}>
              <ParkPlane view={view}>
                <Runner park={park} distance={distance} />
              </ParkPlane>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

interface StopPinProps {
  stop: PlacedStop;
  position: number;
  side: LabelSide;
  scale: number;
  isSelected: boolean;
  onSelect: (id: string) => void;
}

/** Uma parada: o número do exercício (ou o visto, com todas as séries) e o nome ao lado. */
function StopPin({ stop, position, side, scale, isSelected, onSelect }: StopPinProps) {
  const isDone = stop.done >= stop.sets;
  return (
    <button
      type="button"
      aria-pressed={isSelected}
      aria-label={`${stop.name}, ${stop.done} de ${stop.sets} séries`}
      onClick={() => onSelect(stop.id)}
      style={{ left: stop.x * scale, top: stop.y * scale }}
      className={cn(
        // A área de toque passa do círculo: 44px.
        "group absolute -mt-[19px] -ml-[19px] h-[38px] w-[38px] cursor-pointer rounded-full before:absolute before:-inset-[3px] before:rounded-full",
        isSelected && "z-[3]"
      )}
    >
      <span
        className={cn(
          "absolute inset-0 grid place-items-center rounded-full border-[3px] text-[15px] font-bold transition-colors",
          isDone
            ? "border-park-route-edge bg-park-route-done text-park-on-route-done"
            : "border-ink bg-surface text-ink"
        )}
      >
        {isDone ? <Check className="h-[17px] w-[17px]" strokeWidth={3.4} aria-hidden /> : position}
      </span>
      <span
        className={cn(
          "absolute rounded-[14px] px-3 py-1.5 text-[14px] leading-[1.3] font-bold whitespace-nowrap shadow-float transition-colors",
          LABEL_SIDES[side],
          // No celular o percurso encolhe e os nomes se atropelam: só o da parada escolhida.
          isSelected ? "bg-ink text-on-ink" : "bg-surface text-ink group-hover:bg-raised max-sm:hidden"
        )}
      >
        {stop.label}
      </span>
    </button>
  );
}
