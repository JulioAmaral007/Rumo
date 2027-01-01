import type { CSSProperties, ReactNode } from "react";

import type { Point, Rect } from "@/lib/scenery/geometry";
import { cn } from "@/lib/utils";

/** O terreno desenhado: um pouco além do plano, para a janela que não é exatamente dele nunca mostrar a borda. */
export const SCENE_BOUNDS = { minX: -100, minY: -40, maxX: 1484, maxY: 880 } as const;
/** Onde os nomes podem ficar na tela larga: à direita do card, com uma folga da borda. */
export const LABEL_AREA: Rect = { x: 404, y: 20, width: 950, height: 680 };

const STAGE_HEIGHT = {
  month: "xl:h-[756px] min-[87.5rem]:h-[836px]",
  sea: "xl:h-[660px] min-[87.5rem]:h-[720px]",
  town: "xl:h-[600px] min-[87.5rem]:h-[660px]",
} as const;

/** Um card que flutua sobre o mapa na tela larga e fica embaixo dele nas outras. */
export const STAGE_CARD =
  "flex min-w-0 flex-col gap-5 rounded-[24px] px-[18px] py-[22px] sm:rounded-[28px] sm:p-7 xl:absolute xl:left-6 xl:top-6 xl:w-[340px] xl:shadow-[var(--scene-shadow)] min-[87.5rem]:w-[372px]";
export const STAGE_FLOAT = "rounded-[24px] bg-surface xl:absolute xl:shadow-[var(--scene-shadow)]";

interface MapStageProps {
  height: keyof typeof STAGE_HEIGHT;
  /** A cor do chão, à mostra enquanto o desenho não chega. */
  ground?: string;
  map: ReactNode;
  mapRef?: React.Ref<HTMLDivElement>;
  children?: ReactNode;
}

/** O quadro de um mapa com os cards dele. */
export function MapStage({ height, ground, map, mapRef, children }: MapStageProps) {
  return (
    <div className={cn("relative grid gap-3 sm:gap-4 md:grid-cols-2 xl:block xl:overflow-hidden xl:rounded-[28px]", STAGE_HEIGHT[height])}>
      <div
        ref={mapRef}
        className={cn(
          "relative h-[400px] overflow-hidden rounded-[24px] sm:h-[520px] sm:rounded-[28px] md:col-span-2 xl:absolute xl:inset-0 xl:h-auto xl:rounded-none",
          ground
        )}
      >
        {map}
      </div>
      {children}
    </div>
  );
}

interface MapPlaneProps {
  /** O que fica no meio da janela quando o mapa inteiro não cabe. */
  focus: Point;
  children: ReactNode;
}

export function MapPlane({ focus, children }: MapPlaneProps) {
  const style = { "--focus-x": `${-Math.round(focus[0])}px`, "--focus-y": `${-Math.round(focus[1])}px` } as CSSProperties;
  return (
    <div className="landing-plane" style={style}>
      {children}
    </div>
  );
}

/** Um SVG nas medidas do plano. */
export function PlaneSvg({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <svg
      aria-hidden
      width={1384}
      height={860}
      viewBox="0 0 1384 860"
      className={cn("pointer-events-none absolute left-0 top-0 max-w-none overflow-visible", className)}
    >
      {children}
    </svg>
  );
}
