"use client";

import { memo } from "react";

import { sceneColor, type SceneLayer } from "@/lib/scenery/shapes";
import { cn } from "@/lib/utils";

/** As camadas de um cenário, na ordem em que foram desenhadas. */
export const SceneLayers = memo(function SceneLayers({ layers }: { layers: readonly SceneLayer[] }) {
  return layers.map(({ path, fill, stroke, strokeWidth, opacity }, index) => (
    // A lista é sempre refeita inteira: a posição é a identidade da camada.
    <path
      key={index}
      d={path}
      strokeWidth={strokeWidth}
      opacity={opacity}
      style={{ fill: fill ? sceneColor(fill) : "none", stroke: stroke ? sceneColor(stroke) : "none" }}
    />
  ));
});

/** A bússola do logotipo como o "você está aqui" da estrada. */
export function Compass({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
      <circle r={23} strokeWidth={4} style={{ fill: "var(--scene-compass)", stroke: "var(--scene-compass-ring)" }} />
      <path d="M0,-14L10,11L0,5L-10,11Z" style={{ fill: "var(--lime)" }} />
    </g>
  );
}

/** O nome de um lugar do cenário, em duas linhas. */
export function PlaceLabel({ name, detail, isCompact = false, className }: { name: string; detail: string; isCompact?: boolean; className?: string }) {
  return (
    <span
      className={cn(
        "block rounded-[14px] text-left leading-[1.3] whitespace-nowrap shadow-[var(--scene-label-shadow)]",
        isCompact ? "px-2.5 py-1 text-[13px]" : "px-3 py-1.5 text-[14px]",
        "bg-surface text-ink",
        className
      )}
    >
      <strong className="block font-bold">{name}</strong>
      <span className={cn("money block font-medium", isCompact ? "text-[12px]" : "text-[13px]", "text-muted")}>{detail}</span>
    </span>
  );
}
