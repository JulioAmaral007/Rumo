import { polygonPath, type Point, type Rect } from "@/lib/scenery/geometry";
import type { LabelSide } from "@/lib/scenery/label-placement";
import { cn } from "@/lib/utils";

/** Um traço que não volta a aparecer depois do primeiro. */
const NO_REPEAT = 9999;
/** Largura média de uma letra dos nomes, em pixels: basta para escolher o lado deles. */
const LETTER_WIDTH = { title: 7.9, detail: 7.1 } as const;
const LABEL_PADDING = 28;

export const LABEL_SIDES: readonly LabelSide[] = [
  "right",
  "left",
  "above",
  "below",
  "below-right",
  "below-left",
  "above-right",
  "above-left",
];

interface TrackProps {
  path: string;
  /** Onde o trecho começa e quanto anda, em pixels do caminho. */
  from?: number;
  length: number;
  width: number;
  color: string;
  className?: string;
}

/** Um trecho de um caminho. Sem comprimento some, porque a ponta redonda ainda desenharia um ponto. */
export function Track({ path, from = 0, length, width, color, className }: TrackProps) {
  return (
    <path
      d={path}
      fill="none"
      strokeLinejoin="round"
      strokeLinecap="round"
      strokeWidth={width}
      strokeDasharray={`0 ${from.toFixed(1)} ${Math.max(0, length).toFixed(1)} ${NO_REPEAT}`}
      className={className}
      style={{ stroke: color, opacity: length > 0 ? 1 : 0 }}
    />
  );
}

const ARROW = polygonPath([[0, -14], [10, 11], [0, 5], [-10, 11]]);

/** A bússola da marca, apontando para onde o caminho segue. */
export function Compass({ x, y, angle, scale = 1 }: { x: number; y: number; angle: number; scale?: number }) {
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${angle.toFixed(1)}) scale(${scale})`}>
      <circle r={23} strokeWidth={4} style={{ fill: "var(--scene-compass)", stroke: "var(--scene-compass-ring)" }} />
      <path d={ARROW} className="fill-lime" />
    </g>
  );
}

/** A bandeira da chegada, com a ponta no fim do caminho. */
export function Flag({ at: [x, y] }: { at: Point }) {
  return (
    <g transform={`translate(${(x - 22).toFixed(1)} ${(y - 52).toFixed(1)})`}>
      <path d="M22 51C22 51 41 33 41 20A19 19 0 0 0 3 20C3 33 22 51 22 51Z" strokeWidth={3} className="fill-lime stroke-on-lime" />
      <path d="M16 30V11h14l-4 5 4 5H16" strokeWidth={2} strokeLinejoin="round" className="fill-on-lime stroke-on-lime" />
    </g>
  );
}

/** O tamanho que o nome vai ter, para achar lugar para ele antes de desenhar. */
export function measureLabel(title: string, detail = ""): { width: number; height: number } {
  const width = Math.max(title.length * LETTER_WIDTH.title, detail.length * LETTER_WIDTH.detail) + LABEL_PADDING;
  return { width: Math.ceil(width), height: detail ? 50 : 34 };
}

export const boxAround = ([x, y]: Point, size: number): Rect => ({ x: x - size / 2, y: y - size / 2, width: size, height: size });

interface MapLabelProps {
  box: Rect;
  title: string;
  detail?: string;
  isActive?: boolean;
  isWarning?: boolean;
}

/** O nome de um lugar do mapa. */
export function MapLabel({ box, title, detail, isActive = false, isWarning = false }: MapLabelProps) {
  return (
    <span
      className={cn(
        "absolute flex flex-col justify-center whitespace-nowrap rounded-[14px] px-3 text-[14px] leading-[1.3] shadow-[var(--scene-label-shadow)] transition-colors",
        detail ? "items-start" : "items-center",
        isActive ? "z-10 bg-ink text-on-ink" : "bg-surface text-ink"
      )}
      style={{ left: box.x, top: box.y, width: box.width, height: box.height }}
    >
      <strong className="font-bold">{title}</strong>
      {detail && (
        <span className={cn("money text-[13px] font-medium", !isActive && (isWarning ? "text-bad" : "text-muted"))}>
          {isWarning && "▲ "}
          {detail}
        </span>
      )}
    </span>
  );
}
