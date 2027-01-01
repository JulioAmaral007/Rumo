import { useMemo } from "react";
import { Check, Flag } from "lucide-react";

import { getRoutePosition, type RoutePosition, type SalaryMap } from "@/lib/salary-map";
import { densify } from "@/lib/salary-map/geometry";
import { dayMonthLabel } from "@/lib/month";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import type { RouteStop, SalaryRoute } from "@/services/salary-route.service";
import type { CycleEarnings } from "@/types/income";

import { placeLabels, type Box, type LabelRequest, type LabelSide } from "./map-labels";
import type { MapCamera } from "./use-map-camera";

/** Além da primeira, da última e da próxima, quantas contas (as maiores) mostram o nome sem tocar. */
const MAX_EXTRA_NAMES = 3;
const LABEL_HEIGHT = 34;
/** Uma estimativa boa o bastante para escolher o lado: letra de 14px mais as margens. */
const labelWidth = (text: string) => text.length * 7.6 + 26;
const ROUTE_SAMPLE = 9;
/** Mais perto da chegada que isto, em pixels, a bandeira já diz onde se está: a seta a cobriria. */
const ARROW_CLEARANCE = 30;

/** Onde fica o nome em relação ao centro do marcador; `--gap` é a distância. */
const SIDE_CLASS: Record<LabelSide, string> = {
  right: "left-(--gap) top-0 -translate-y-1/2",
  left: "right-(--gap) top-0 -translate-y-1/2",
  above: "bottom-(--gap) left-0 -translate-x-1/2",
  below: "top-(--gap) left-0 -translate-x-1/2",
  "below-right": "top-(--gap) -left-3.5",
  "below-left": "top-(--gap) -right-3.5",
  "above-right": "bottom-(--gap) -left-3.5",
  "above-left": "bottom-(--gap) -right-3.5",
};

const boxAround = ({ x, y }: RoutePosition, radius: number): Box => ({
  x: x - radius,
  y: y - radius,
  width: radius * 2,
  height: radius * 2,
});

interface LabelProps {
  side: LabelSide;
  gap: number;
  tone?: "surface" | "ink";
  children: React.ReactNode;
}

function Label({ side, gap, tone = "surface", children }: LabelProps) {
  return (
    <span
      className={cn(
        "absolute rounded-[14px] px-3 py-1.5 text-left text-[14px] leading-[1.3] whitespace-nowrap shadow-float",
        tone === "ink" ? "bg-ink text-on-ink" : "bg-surface text-ink",
        SIDE_CLASS[side]
      )}
      style={{ "--gap": `${gap}px` } as React.CSSProperties}
    >
      {children}
    </span>
  );
}

/** As contas que mostram o nome: as que orientam o caminho e as maiores. */
function getNamedStops({ stops, nextStop }: SalaryRoute): Set<string> {
  const named = new Set([stops[0]?.id, stops.at(-1)?.id, nextStop?.id].filter((id) => id !== undefined));
  const biggest = stops.filter(({ id }) => !named.has(id)).sort((a, b) => b.amount - a.amount);
  for (const { id } of biggest.slice(0, MAX_EXTRA_NAMES)) named.add(id);
  return named;
}

/** O valor da conta e se o que já foi ganho paga ela. */
function describeStop({ amount, isCovered, missing }: RouteStop, isUnknown: boolean): string {
  const status = isCovered ? ", já coberta" : isUnknown ? "" : `, faltam ${formatCurrencyBRL(missing)}`;
  return `${formatCurrencyBRL(amount)}${status}`;
}

interface MapPinsProps {
  map: SalaryMap;
  /** Pixels do mapa por real. */
  scale: number;
  route: SalaryRoute;
  earnings: CycleEarnings;
  camera: MapCamera;
  today: string;
  /** Os valores em movimento, até chegarem aos de `route`. */
  earned: number;
  arrival: number;
  pickedId: string | null;
  onPick: (id: string | null) => void;
}

/** O que fica sobre o caminho: as contas (um toque diz o valor e quanto falta), a saída, a seta e a chegada. */
export function MapPins({ map, scale, route, earnings, camera, today, earned, arrival, pickedId, onPick }: MapPinsProps) {
  const { stops, coveredOn, leftover } = route;
  const { isUnknown, start: startDate, end: endDate } = earnings;
  const named = useMemo(() => getNamedStops(route), [route]);
  const lastId = stops.at(-1)?.id;
  const start = useMemo(() => getRoutePosition(map, 0), [map]);
  const finishText = `${formatCurrencyBRL(Math.abs(leftover))} ${leftover >= 0 ? "de sobra" : "faltando"}`;
  const startText = `Saída, ${dayMonthLabel(startDate)}`;
  const nameOf = (stop: RouteStop) =>
    stop.id === lastId && !isUnknown ? (coveredOn ? `Contas pagas, ${dayMonthLabel(coveredOn)}` : "Todas as contas") : stop.name;

  const points = stops.map((stop) => ({ stop, ...getRoutePosition(map, stop.position * scale) }));
  const sides = useMemo(() => {
    const target = getRoutePosition(map, route.earned * scale);
    const finish = getRoutePosition(map, route.arrival * scale);
    const places = route.stops.map((stop) => ({ stop, ...getRoutePosition(map, stop.position * scale) }));
    const radiusOf = (id: string) => (named.has(id) ? 16 : 10);
    const labels: LabelRequest[] = places
      .filter(({ stop }) => named.has(stop.id) || stop.id === pickedId)
      .reverse()
      .map(({ stop, x, y }) => ({
        id: stop.id,
        x,
        y,
        width: Math.max(
          labelWidth(stop.id === lastId ? "Contas pagas, 00/00" : stop.name),
          stop.id === pickedId ? labelWidth(describeStop(stop, isUnknown)) : 0
        ),
        height: stop.id === pickedId ? LABEL_HEIGHT + 18 : LABEL_HEIGHT,
        gap: radiusOf(stop.id) + 9,
      }));
    labels.push({ id: "start", ...start, width: labelWidth(startText), height: LABEL_HEIGHT, gap: route.earned > 0 ? 21 : 34 });
    if (!isUnknown) {
      labels.unshift({
        id: "finish",
        x: finish.x,
        y: finish.y - 30,
        width: labelWidth(finishText),
        height: 56,
        gap: 30,
        sides: ["left", "right"],
      });
    }
    return placeLabels({
      labels,
      obstacles: [
        ...camera.cards,
        ...places.map((place) => boxAround(place, radiusOf(place.stop.id))),
        ...(isUnknown ? [] : [boxAround(target, 27), { x: finish.x - 24, y: finish.y - 54, width: 48, height: 56 }]),
      ],
      route: densify(map.route, ROUTE_SAMPLE),
      visible: camera.visible,
    });
  }, [map, scale, route, start, named, pickedId, lastId, startText, finishText, isUnknown, camera]);

  const arrow = getRoutePosition(map, earned * scale);
  const flag = getRoutePosition(map, arrival * scale);
  const isClosed = endDate < today;
  const showsArrow = (arrival - earned) * scale > ARROW_CLEARANCE;

  return (
    <>
      <span className="absolute" style={{ left: start.x, top: start.y }}>
        <span className="absolute -top-[11px] -left-[11px] h-[22px] w-[22px] rounded-full border-[3px] border-route-done bg-surface" />
        <Label side={sides.start ?? "right"} gap={route.earned > 0 || isUnknown ? 21 : 34}>
          {startText}
        </Label>
      </span>

      {points.map(({ stop, x, y }) => {
        const isBig = named.has(stop.id);
        const isPicked = stop.id === pickedId;
        // A conta fica coberta quando a seta passa por ela, e não antes.
        const isCovered = stop.isCovered && earned >= stop.position - 0.005;
        const detail = describeStop(stop, isUnknown);
        return (
          <button
            key={stop.id}
            type="button"
            aria-label={`${stop.name}, ${detail}`}
            aria-pressed={isPicked}
            onClick={() => onPick(isPicked ? null : stop.id)}
            className={cn("absolute h-0 w-0 cursor-pointer outline-none", isPicked && "z-10")}
            style={{ left: x, top: y }}
          >
            <span
              className={cn(
                "absolute grid -translate-1/2 place-items-center rounded-full border-[3px] transition-colors [button:focus-visible>&]:outline-3 [button:focus-visible>&]:outline-offset-2 [button:focus-visible>&]:outline-ink",
                "after:absolute after:-inset-1.5 after:rounded-full",
                isBig ? "h-8 w-8" : "h-[22px] w-[22px]",
                isCovered ? "border-route-edge bg-route-done text-route-edge" : "border-ink bg-surface"
              )}
            >
              {isCovered && <Check className={isBig ? "h-4 w-4" : "h-3 w-3"} strokeWidth={3.4} aria-hidden />}
            </span>
            {(isBig || isPicked) && (
              <Label side={sides[stop.id] ?? "right"} gap={(isBig ? 16 : 10) + 9} tone={stop.id === lastId ? "ink" : "surface"}>
                <span className="font-bold">{isPicked ? stop.name : nameOf(stop)}</span>
                {isPicked && <span className="block font-medium">{detail}</span>}
              </Label>
            )}
          </button>
        );
      })}

      {!isUnknown && (
        <>
          <span className="absolute z-[1]" style={{ left: flag.x, top: flag.y }}>
            <span className="absolute -top-[50px] -left-[22px] grid h-11 w-11 place-items-center rounded-full rounded-br-none border-[3px] border-on-lime bg-lime text-on-lime [transform:rotate(45deg)]">
              <Flag className="h-5 w-5 -rotate-45 fill-current" strokeWidth={2.2} aria-hidden />
            </span>
            <span
              className={cn(
                "absolute bottom-3.5 flex flex-col rounded-[16px] bg-on-lime px-3.5 py-2 text-[14px] leading-[1.3] whitespace-nowrap text-on-deep shadow-float",
                sides.finish === "right" ? "left-[30px]" : "right-[30px]"
              )}
            >
              <span className="font-medium">
                {isClosed ? "Chegou em" : "Chega em"} {dayMonthLabel(endDate)}
              </span>
              <strong className={leftover >= 0 ? "text-lime" : "text-on-deep-warn"}>{finishText}</strong>
            </span>
          </span>
          {showsArrow && (
            <svg aria-hidden width={1} height={1} className="pointer-events-none absolute top-0 left-0 z-[4] overflow-visible">
              {!isClosed && <circle cx={arrow.x} cy={arrow.y} r={26} className="origin-center animate-route-pulse fill-route-ahead [transform-box:fill-box] motion-reduce:animate-none motion-reduce:opacity-35" />}
              <g transform={`translate(${arrow.x.toFixed(1)} ${arrow.y.toFixed(1)}) rotate(${arrow.angle.toFixed(1)})`}>
                <circle r={23} strokeWidth={4} className="fill-on-lime stroke-on-deep" />
                <path d="M0,-14L10,11L0,5L-10,11Z" className="fill-lime" />
              </g>
            </svg>
          )}
        </>
      )}
    </>
  );
}
