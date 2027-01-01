"use client";

import { memo, useEffect, useState } from "react";

import { linePath, measureLine, positionAt, type Point } from "@/lib/scenery/geometry";
import { sceneColor, type SceneLayer } from "@/lib/scenery/shapes";
import { cn } from "@/lib/utils";

/** Um traço que nunca volta a aparecer depois do primeiro. */
const NO_REPEAT = 9999;
const VOYAGE_MS = 1400;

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

/** A bússola do logotipo como barco (no mapa) e como o "você está aqui" (na estrada). */
export function Compass({ x, y, angle = 0, scale = 1, isPulsing = false }: { x: number; y: number; angle?: number; scale?: number; isPulsing?: boolean }) {
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${scale})`}>
      {isPulsing && <circle className="scene-pulse" r={26} style={{ fill: "var(--scene-ahead)" }} />}
      <g transform={`rotate(${angle.toFixed(1)})`}>
        <circle r={23} strokeWidth={4} style={{ fill: "var(--scene-compass)", stroke: "var(--scene-compass-ring)" }} />
        <path d="M0,-14L10,11L0,5L-10,11Z" style={{ fill: "var(--lime)" }} />
      </g>
    </g>
  );
}

interface VoyageProps {
  route: readonly Point[];
  /** Quanto da rota já foi feito, de 0 a 1. */
  progress: number;
  isCompact: boolean;
}

/** A rota pontilhada até a ilha, o trecho já navegado e o barco. */
export function Voyage({ route, progress, isCompact }: VoyageProps) {
  if (route.length < 2) return null;
  const path = linePath(route);
  const walked = measureLine(route) * progress;
  const boat = positionAt(route, walked);
  const k = isCompact ? 0.6 : 1;
  return (
    <>
      <g fill="none">
        <path d={path} strokeWidth={20 * k} opacity={0.55} style={{ stroke: "var(--scene-halo)" }} />
        <path d={path} strokeWidth={7 * k} strokeDasharray={`2 ${15 * k}`} style={{ stroke: "var(--scene-ahead)" }} />
        {walked > 0 && (
          <path d={path} strokeWidth={11 * k} strokeDasharray={`${walked.toFixed(1)} ${NO_REPEAT}`} style={{ stroke: "var(--scene-sailed)" }} />
        )}
      </g>
      <Compass x={boat.x} y={boat.y} angle={boat.angle} scale={isCompact ? 0.68 : 1} isPulsing />
    </>
  );
}

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

/** O barco indo do porto à ilha. Sem animação (movimento reduzido), ele já chega. */
export function SailingVoyage({ route, isCompact, onArrive }: Omit<VoyageProps, "progress"> & { onArrive: () => void }) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const duration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : VOYAGE_MS;
    let start: number | null = null;
    let frame = requestAnimationFrame(function step(now: number) {
      start ??= now;
      const t = duration === 0 ? 1 : Math.min((now - start) / duration, 1);
      if (t >= 1) {
        onArrive();
        return;
      }
      setProgress(ease(t));
      frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [onArrive]);

  return <Voyage route={route} progress={progress} isCompact={isCompact} />;
}

/** O nome de um lugar do cenário, em duas linhas. */
export function PlaceLabel({ name, detail, isSelected = false, isCompact = false, className }: { name: string; detail: string; isSelected?: boolean; isCompact?: boolean; className?: string }) {
  return (
    <span
      className={cn(
        "block rounded-[14px] text-left leading-[1.3] whitespace-nowrap shadow-[var(--scene-label-shadow)] transition-colors",
        isCompact ? "px-2.5 py-1 text-[13px]" : "px-3 py-1.5 text-[14px]",
        isSelected ? "bg-ink text-on-ink" : "bg-surface text-ink",
        className
      )}
    >
      <strong className="block font-bold">{name}</strong>
      <span className={cn("money block font-medium", isCompact ? "text-[12px]" : "text-[13px]", isSelected ? "text-on-ink/85" : "text-muted")}>{detail}</span>
    </span>
  );
}
