"use client";

import { useMemo, useState } from "react";

import { useTweenedNumber } from "@/components/ui/use-tweened-number";
import { getRoutePosition, getSalaryMap } from "@/lib/salary-map";
import { parseMonthKey } from "@/lib/month";
import { cn } from "@/lib/utils";
import type { SalaryRoute } from "@/services/salary-route.service";
import type { CycleEarnings } from "@/types/income";

import { BACKDROP_RISE } from "./board-layout";
import { MapPins } from "./map-pins";
import { MapTerrain, mapColor } from "./map-terrain";
import type { MapCamera } from "./use-map-camera";

const ROUTE_EDGE = 24;
const ROUTE_WIDTH = 15;
/** O trecho das contas que o salário não alcança: um fio, porque ainda não é caminho andado nem previsto. */
const SHORT_WIDTH = 6;
/** Intervalo depois do traço que garante que ele não se repete. */
const NO_REPEAT = 99999;

const dash = (from: number, to: number) => `0 ${from.toFixed(1)} ${Math.max(0, to - from).toFixed(1)} ${NO_REPEAT}`;

interface MapStageProps {
  route: SalaryRoute;
  earnings: CycleEarnings;
  camera: MapCamera;
  today: string;
}

/**
 * O mapa atrás do topo do painel, de uma borda à outra da janela: a paisagem do mês, o caminho do salário (escuro até
 * onde já foi ganho, lima até a chegada) e as paradas, que se tocam. Use com `key` no mês: outro mês é outro mapa.
 */
export function MapStage({ route, earnings, camera, today }: MapStageProps) {
  const { monthIndex } = parseMonthKey(earnings.month);
  const map = getSalaryMap(monthIndex);
  const [pickedId, setPickedId] = useState<string | null>(null);
  // Lançar um dia faz a seta andar; experimentar outra jornada faz a chegada andar.
  const earned = useTweenedNumber(route.earned);
  const arrival = useTweenedNumber(route.arrival);

  const scale = map.routeLength / route.length;
  // Sem salário conhecido, o caminho é só o das contas.
  const end = earnings.isUnknown ? route.bills : arrival;
  const dots = useMemo(
    () => route.dayMarks.map((value) => getRoutePosition(map, value * scale)),
    [route.dayMarks, map, scale]
  );
  const transform = `translate(${camera.x}px, ${camera.y}px)`;
  const moves = cn(!camera.isWide && "transition-transform duration-[550ms]");

  return (
    <>
      <div
        aria-hidden
        className="absolute bottom-0 left-1/2 -z-10 w-screen -translate-x-1/2 overflow-hidden [mask-image:linear-gradient(to_bottom,black_calc(100%-5rem),transparent)]"
        style={{ top: -BACKDROP_RISE, background: mapColor(map.ground) }}
      >
        <svg
          width={1}
          height={1}
          className={cn("absolute left-1/2 overflow-visible", moves)}
          style={{ top: BACKDROP_RISE, transform }}
        >
          <MapTerrain monthIndex={monthIndex} {...camera.terrain}>
            <g fill="none" strokeLinejoin="round" strokeLinecap="round">
              <path d={map.routePath} className="stroke-route-edge" strokeWidth={ROUTE_EDGE} strokeDasharray={dash(0, end * scale)} />
              {!earnings.isUnknown && route.bills > arrival && (
                <path
                  d={map.routePath}
                  className="stroke-bad"
                  strokeWidth={SHORT_WIDTH}
                  strokeDasharray={dash(arrival * scale, route.bills * scale)}
                />
              )}
              <path d={map.routePath} className="stroke-route-ahead" strokeWidth={ROUTE_WIDTH} strokeDasharray={dash(0, end * scale)} />
              {earned > 0 && (
                <path d={map.routePath} className="stroke-route-done" strokeWidth={ROUTE_WIDTH} strokeDasharray={dash(0, earned * scale)} />
              )}
            </g>
            {dots.map(({ x, y }, index) => (
              <circle key={index} cx={x} cy={y} r={3} className="fill-route-edge" />
            ))}
          </MapTerrain>
        </svg>
      </div>

      {/* Acima do fundo e abaixo dos cards, que vêm depois e são `relative`. */}
      <div className="absolute inset-y-0 left-1/2 w-screen -translate-x-1/2 overflow-hidden" style={{ clipPath: camera.clipPath }}>
        <div className={cn("absolute top-0 left-1/2 h-0 w-0", moves)} style={{ transform }}>
          <MapPins
            map={map}
            scale={scale}
            route={route}
            earnings={earnings}
            camera={camera}
            today={today}
            earned={earned}
            arrival={arrival}
            pickedId={pickedId}
            onPick={setPickedId}
          />
        </div>
      </div>
    </>
  );
}
