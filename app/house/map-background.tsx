import { memo, useMemo } from "react";

import { buildCity } from "@/lib/house-map/city";
import type { StreetShape } from "@/lib/house-map/streets";

import { MAP_LAYER_CLASS } from "./map-layout";
import type { MapView } from "./use-map-view";

const STREET_WIDTH = 13;
const STREET_EDGE = 9;
const MARK_HALF = 17;
/** No celular o mapa encolhe: a rua engrossa para continuar legível. */
const MIN_SCREEN_SHARE = 0.75;
/** Traço que nunca volta a aparecer depois do primeiro. */
const NO_REPEAT = 9999;
const FILL_TRANSITION = "transition-[stroke-dasharray] duration-[800ms]";

const City = memo(function City({ x, y, width, height }: MapView["city"]) {
  const layers = useMemo(() => buildCity({ x, y, width, height }), [x, y, width, height]);
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      {layers.map(({ path, color, stroke, outline }, index) => (
        // A lista só é refeita inteira: a posição é a identidade da camada.
        <path
          key={index}
          d={path}
          style={{ fill: `var(--map-${color})`, stroke: stroke ? `var(--map-${outline ?? color})` : undefined, strokeWidth: stroke }}
        />
      ))}
    </g>
  );
});

function dash(from: number, length: number): string {
  return `0 ${from.toFixed(1)} ${Math.max(0, length).toFixed(1)} ${NO_REPEAT}`;
}

/** Um traço de comprimento zero com ponta redonda ainda desenha um ponto: some com ele. */
function visibility(length: number): number {
  return length > 0 ? 1 : 0;
}

function Streets({ streets, scale }: { streets: readonly StreetShape[]; scale: number }) {
  const thickness = Math.max(1, MIN_SCREEN_SHARE / scale);
  const width = STREET_WIDTH * thickness;
  const edge = width + STREET_EDGE * thickness;

  return (
    <g fill="none" strokeLinejoin="round" strokeLinecap="round">
      {streets.map((street) => (
        <path
          key={street.category}
          d={street.path}
          strokeWidth={edge}
          strokeDasharray={dash(0, Math.max(street.length, street.filled))}
          className={FILL_TRANSITION}
          style={{ stroke: "var(--map-street-edge)" }}
        />
      ))}
      {streets.map((street) => (
        <g key={street.category} strokeWidth={width}>
          <path d={street.path} strokeDasharray={dash(0, street.length)} style={{ stroke: "var(--map-street-ahead)" }} />
          <path
            d={street.path}
            strokeDasharray={dash(0, Math.min(street.filled, street.length))}
            className={FILL_TRANSITION}
            style={{ stroke: "var(--map-street-done)", opacity: visibility(street.filled) }}
          />
          {/* O que passou da meta segue além do marcador, na cor de falta. */}
          <path
            d={street.path}
            strokeDasharray={dash(street.length, street.filled - street.length)}
            className={FILL_TRANSITION}
            style={{ stroke: "var(--bad)", opacity: visibility(street.filled - street.length) }}
          />
        </g>
      ))}
      {streets.map(({ category, expected }) =>
        expected ? (
          <g
            key={category}
            transform={`translate(${expected.point[0].toFixed(1)} ${expected.point[1].toFixed(1)}) rotate(${(expected.angle + 90).toFixed(1)}) scale(${thickness})`}
          >
            <path d={`M${-MARK_HALF} 0H${MARK_HALF}`} strokeWidth={9} style={{ stroke: "var(--map-street-edge)" }} />
            <path d={`M${-MARK_HALF} 0H${MARK_HALF}`} strokeWidth={4} style={{ stroke: "var(--ink)" }} />
          </g>
        ) : null
      )}
    </g>
  );
}

interface MapBackgroundProps {
  view: MapView | null;
  streets: readonly StreetShape[];
  ref: React.Ref<HTMLDivElement>;
}

/**
 * O mapa atrás do topo da casa: de uma borda à outra da janela, começando atrás do cabeçalho e se desfazendo no fundo
 * da página logo acima dos cards. Só desenho; os marcadores que se tocam estão em `MapPins`, por cima.
 */
export function MapBackground({ view, streets, ref }: MapBackgroundProps) {
  const [left, top] = view?.toScreen([0, 0]) ?? [0, 0];
  const [layerX, layerY] = view?.layerOrigin ?? [0, 0];

  return (
    <div
      ref={ref}
      aria-hidden
      className={MAP_LAYER_CLASS}
    >
      {view && (
        <svg className="absolute inset-0 h-full w-full">
          <g transform={`translate(${left - layerX} ${top - layerY}) scale(${view.scale})`}>
            <City {...view.city} />
            <Streets streets={streets} scale={view.scale} />
          </g>
        </svg>
      )}
    </div>
  );
}
