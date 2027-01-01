"use client";

import { useMemo } from "react";

import { MapTerrain } from "@/app/_dashboard/map-terrain";
import { Compass, Flag, LABEL_SIDES, MapLabel, Track, boxAround, measureLabel } from "@/app/_landing/map-marks";
import { useTweenedNumber } from "@/components/ui/use-tweened-number";
import { getRoutePosition, type SalaryMap } from "@/lib/salary-map";
import { densify } from "@/lib/salary-map/geometry";
import { placeAllLabels, type LabelRequest } from "@/lib/scenery/label-placement";
import { cn } from "@/lib/utils";

import type { AuthRoute } from "./auth-route";
import type { AuthCamera } from "./use-auth-camera";

const ROUTE = { edge: 24, width: 15 } as const;
const STOP_RADIUS = 18;
const ICON_SIZE = 20;
/** No celular o mapa encolhe: as marcas param de encolher aqui, para continuarem legíveis. */
const MIN_MARKER_SCALE = 0.7;
const LABEL_GAP = 9;

interface AuthMapProps {
  monthIndex: number;
  map: SalaryMap;
  camera: AuthCamera;
  route: AuthRoute;
  /** De 0 a 1: quanto do caminho a seta já andou. */
  progress: number;
}

/**
 * O mês como um caminho, com o que o app acompanha nas paradas e a sobra na chegada. Só ilustração: a seta anda
 * conforme o formulário é preenchido e vai até a bandeira no envio.
 */
export function AuthMap({ monthIndex, map, camera, route, progress }: AuthMapProps) {
  const { width, height, x, y, scale, isWide, free, terrain } = camera;
  const { stops, finish } = route;
  // Um intervalo a mais que as paradas: a última não fica em cima da bandeira.
  const step = map.routeLength / (stops.length + 1);
  const walked = useTweenedNumber(progress >= 1 ? map.routeLength : Math.round(progress * stops.length) * step);
  const markerScale = Math.max(1, MIN_MARKER_SCALE / scale);

  const places = useMemo(() => stops.map((stop, index) => ({ ...stop, ...getRoutePosition(map, (index + 1) * step) })), [
    map,
    stops,
    step,
  ]);
  const end = map.route[map.route.length - 1];
  const arrow = getRoutePosition(map, walked);

  // Os nomes são medidos e postos em pixels da tela, para terem sempre o mesmo tamanho de letra.
  const labels = useMemo(() => {
    const onScreen = (px: number, py: number): [number, number] => [x + px * scale, y + py * scale];
    const size = STOP_RADIUS * scale;
    const [finishX, finishY] = onScreen(end[0], end[1]);
    const start = map.route[0];
    const taken = [
      ...places.map((place) => boxAround(onScreen(place.x, place.y), size * 2 + 4)),
      boxAround(onScreen(start[0], start[1]), 52 * scale),
      { x: finishX - 24 * scale, y: finishY - 54 * scale, width: 48 * scale, height: 56 * scale },
    ];
    const requests: LabelRequest[] = [
      { x: finishX, y: finishY - 30 * scale, ...measureLabel(finish), gap: 20 * scale + LABEL_GAP, sides: ["right", "left", "above"] },
      ...places.map((place) => {
        const [px, py] = onScreen(place.x, place.y);
        return { x: px, y: py, ...measureLabel(place.label), gap: size + LABEL_GAP, sides: LABEL_SIDES };
      }),
    ];
    const bounds = { x: free.left - 12, y: free.top - 12, width: free.right - free.left + 12, height: free.bottom - free.top + 24 };
    const line = densify(map.route).map(([px, py]) => onScreen(px, py));
    return placeAllLabels(requests, { bounds, taken, line });
  }, [map, places, end, finish, x, y, scale, free]);
  const [finishBox, ...stopBoxes] = labels;

  return (
    <>
      <svg width={width} height={height} className="absolute left-0 top-0">
        <g transform={`translate(${x} ${y}) scale(${scale})`}>
          <MapTerrain monthIndex={monthIndex} {...terrain}>
            <Track path={map.routePath} length={map.routeLength} width={ROUTE.edge} color="var(--route-edge)" />
            <Track path={map.routePath} length={map.routeLength} width={ROUTE.width} color="var(--route-ahead)" />
            <Track path={map.routePath} length={walked} width={ROUTE.width} color="var(--route-done)" />
          </MapTerrain>

          {places.map(({ label, icon: Icon, x: stopX, y: stopY }, index) => {
            const isPassed = walked >= (index + 1) * step - 2;
            return (
              <g key={label} transform={`translate(${stopX} ${stopY}) scale(${markerScale})`}>
                <circle
                  r={STOP_RADIUS}
                  strokeWidth={3}
                  className={cn("transition-colors", isPassed ? "fill-route-done stroke-route-edge" : "fill-surface stroke-ink")}
                />
                <Icon
                  x={-ICON_SIZE / 2}
                  y={-ICON_SIZE / 2}
                  width={ICON_SIZE}
                  height={ICON_SIZE}
                  strokeWidth={2.2}
                  className={isPassed ? "text-route-edge" : "text-ink"}
                />
              </g>
            );
          })}

          <g transform={`translate(${end[0]} ${end[1]}) scale(${markerScale}) translate(${-end[0]} ${-end[1]})`}>
            <Flag at={end} />
          </g>
          <circle
            cx={arrow.x}
            cy={arrow.y}
            r={26 * markerScale}
            className="origin-center animate-route-pulse fill-route-ahead [transform-box:fill-box] motion-reduce:animate-none motion-reduce:opacity-35"
          />
          <Compass x={arrow.x} y={arrow.y} angle={arrow.angle} scale={markerScale} />
        </g>
      </svg>

      {isWide && (
        <>
          {places.map(({ label }, index) => (
            <MapLabel key={label} box={stopBoxes[index]} title={label} />
          ))}
          <span
            className="absolute flex items-center justify-center whitespace-nowrap rounded-[14px] bg-on-lime px-3 text-[14px] font-bold text-lime shadow-float"
            style={{ left: finishBox.x, top: finishBox.y, width: finishBox.width, height: finishBox.height }}
          >
            {finish}
          </span>
        </>
      )}
    </>
  );
}
