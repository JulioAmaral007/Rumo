"use client";

import { useState } from "react";

import { formatDecimal } from "@/lib/decimal";
import { dayMonthLabel } from "@/lib/month";
import { cn } from "@/lib/utils";
import type { SeriesPoint } from "@/types/workout";

import { formatDelta } from "./format";

export interface ChartSeries {
  id: string;
  label: string;
  unit: string;
  points: SeriesPoint[];
}

/** Uma série por cor, na ordem: o traço verde é a principal; a segunda, quando há, é azul-lavanda. */
const STROKES = ["var(--surplus)", "var(--single)"] as const;
const DOTS = ["border-surplus", "border-single"] as const;

/** Folga de cima e de baixo, em % da altura: o primeiro e o último valor não grudam na borda. */
const PAD = 14;

interface Layout {
  firstTime: number;
  lastTime: number;
  min: number;
  max: number;
}

function layoutOf(series: ChartSeries[]): Layout {
  const points = series.flatMap((item) => item.points);
  const times = points.map((point) => Date.parse(point.date));
  const values = points.map((point) => point.value);
  return {
    firstTime: Math.min(...times),
    lastTime: Math.max(...times),
    min: Math.min(...values),
    max: Math.max(...values),
  };
}

/** Onde o ponto cai, de 0 a 100: o tempo na horizontal, o valor na vertical (maior em cima). */
function place(layout: Layout, point: SeriesPoint): { x: number; y: number } {
  const timeSpan = layout.lastTime - layout.firstTime;
  const valueSpan = layout.max - layout.min;
  return {
    x: timeSpan > 0 ? ((Date.parse(point.date) - layout.firstTime) / timeSpan) * 100 : 50,
    y: valueSpan > 0 ? PAD + (1 - (point.value - layout.min) / valueSpan) * (100 - 2 * PAD) : 50,
  };
}

function polyline(layout: Layout, points: SeriesPoint[]): string {
  return points
    .map((point) => {
      const { x, y } = place(layout, point);
      return `${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join(" ");
}

/** O valor da série no dia: o do próprio dia ou, sem ele, o último antes. `null` antes do primeiro. */
function valueOn(series: ChartSeries, date: string): SeriesPoint | null {
  return series.points.filter((point) => point.date <= date).at(-1) ?? null;
}

function formatValue(value: number, unit: string): string {
  return `${formatDecimal(value, 2)} ${unit}`;
}

/** Uma linha pequena, só o desenho: o resto está na legenda do item. */
export function Sparkline({ series, className }: { series: ChartSeries[]; className?: string }) {
  const layout = layoutOf(series);
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden className={cn("h-6 w-16 flex-none", className)}>
      {series.map((item, index) =>
        item.points.length > 1 ? (
          <polyline
            key={item.id}
            points={polyline(layout, item.points)}
            fill="none"
            stroke={STROKES[index]}
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        ) : (
          <circle key={item.id} cx={50} cy={50} r={6} fill={STROKES[index]} />
        )
      )}
    </svg>
  );
}

/**
 * A evolução de uma ou duas séries no tempo, na mesma escala. "Arrastar para ler", como nos outros gráficos: o dedo
 * passa pelo desenho e os valores aparecem num painel fixo acima dele. Os pontos ficam onde a data cai, não
 * igualmente espaçados: duas semanas sem treinar aparecem como duas semanas.
 */
export function ProgressChart({ series }: { series: ChartSeries[] }) {
  const layout = layoutOf(series);
  const dates = [...new Set(series.flatMap((item) => item.points.map((point) => point.date)))].sort();
  const [activeDate, setActiveDate] = useState<string | null>(null);
  // Em repouso, o painel mostra o último ponto.
  const shownDate = activeDate && dates.includes(activeDate) ? activeDate : dates[dates.length - 1];
  const isMulti = series.length > 1;

  function follow(event: React.PointerEvent<HTMLDivElement>) {
    // As posições são em % da área do desenho, que é o pai da camada que recebe o toque (ela passa 8px para cada lado).
    const area = event.currentTarget.parentElement;
    if (!area) return;
    const { left, width } = area.getBoundingClientRect();
    const at = Math.min(1, Math.max(0, (event.clientX - left) / width)) * 100;
    let nearest = dates[0];
    let nearestGap = Number.POSITIVE_INFINITY;
    for (const date of dates) {
      const gap = Math.abs(place(layout, { date, value: layout.min, reps: null }).x - at);
      if (gap < nearestGap) {
        nearest = date;
        nearestGap = gap;
      }
    }
    setActiveDate(nearest);
  }

  const cursorX = place(layout, { date: shownDate, value: layout.min, reps: null }).x;
  const [first] = series;

  return (
    <div>
      <div className="rounded-[20px] bg-sunken px-[18px] py-4" aria-live="polite">
        <p className="text-[13px] text-muted">{dayMonthLabel(shownDate)}</p>
        {isMulti ? (
          <ul className="mt-1.5 space-y-1">
            {series.map((item, index) => {
              const point = valueOn(item, shownDate);
              return (
                <li key={item.id} className="flex items-baseline gap-2.5">
                  <span aria-hidden className={cn("h-3 w-3 flex-none translate-y-0.5 rounded-full border-[3px]", DOTS[index])} />
                  <span className="text-[13px] text-muted">{item.label}</span>
                  <span className="display ml-auto text-[24px] leading-tight text-ink">
                    {point ? formatValue(point.value, item.unit) : "—"}
                  </span>
                </li>
              );
            })}
          </ul>
        ) : (
          <>
            <p className="display mt-0.5 text-[clamp(32px,3.4vw,40px)] leading-tight text-ink">
              {formatValue(valueOn(first, shownDate)?.value ?? 0, first.unit)}
              {valueOn(first, shownDate)?.reps != null && (
                <span className="ml-1.5 text-[0.5em] font-medium tracking-normal text-faint">
                  × {valueOn(first, shownDate)?.reps}
                </span>
              )}
            </p>
            {first.points.length > 1 && (
              <p className="mt-0.5 text-[13px] text-muted">
                {formatDelta((valueOn(first, shownDate)?.value ?? 0) - first.points[0].value)} {first.unit} desde{" "}
                {dayMonthLabel(first.points[0].date)}
              </p>
            )}
          </>
        )}
      </div>

      <div className="mt-5 flex h-36">
        {/* Os extremos do eixo: o maior e o menor valor que aparecem. */}
        <div className="relative w-11 flex-none" aria-hidden>
          {layout.max !== layout.min ? (
            <>
              <span className="absolute right-2 -translate-y-1/2 text-[11px] text-faint sm:text-[12px]" style={{ top: `${PAD}%` }}>
                {formatDecimal(layout.max, 1)}
              </span>
              <span className="absolute right-2 -translate-y-1/2 text-[11px] text-faint sm:text-[12px]" style={{ top: `${100 - PAD}%` }}>
                {formatDecimal(layout.min, 1)}
              </span>
            </>
          ) : (
            <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[11px] text-faint sm:text-[12px]">
              {formatDecimal(layout.max, 1)}
            </span>
          )}
        </div>

        <div className="relative min-w-0 flex-1 px-2">
          <div className="relative h-full">
            <span aria-hidden className="absolute inset-x-0 h-px bg-line" style={{ top: `${PAD}%` }} />
            <span aria-hidden className="absolute inset-x-0 h-px bg-line" style={{ top: `${100 - PAD}%` }} />

            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden className="absolute inset-0 h-full w-full overflow-visible">
              {series.map((item, index) =>
                item.points.length > 1 ? (
                  <g key={item.id}>
                    {!isMulti && (
                      <polygon
                        points={`${polyline(layout, item.points)} ${place(layout, item.points[item.points.length - 1]).x},100 ${place(layout, item.points[0]).x},100`}
                        fill="var(--lime)"
                        fillOpacity={0.22}
                      />
                    )}
                    <polyline
                      points={polyline(layout, item.points)}
                      fill="none"
                      stroke={STROKES[index]}
                      strokeWidth={2.5}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      vectorEffect="non-scaling-stroke"
                    />
                  </g>
                ) : null
              )}
            </svg>

            <span aria-hidden className="absolute inset-y-0 w-px bg-ink/25" style={{ left: `${cursorX}%` }} />

            {series.map((item, index) =>
              item.points.map((point) => {
                const { x, y } = place(layout, point);
                const isShown = point.date === shownDate;
                return (
                  <span
                    key={`${item.id}-${point.date}`}
                    aria-hidden
                    className={cn(
                      "absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] bg-surface transition-[width,height] ",
                      DOTS[index],
                      isShown ? "h-4 w-4" : "h-2.5 w-2.5"
                    )}
                    style={{ left: `${x}%`, top: `${y}%` }}
                  />
                );
              })
            )}

            <div
              role="img"
              aria-label={`Gráfico de ${series.map((item) => item.label).join(" e ")}, de ${dayMonthLabel(dates[0])} a ${dayMonthLabel(dates[dates.length - 1])}`}
              className="absolute -inset-x-2 inset-y-0 touch-pan-y select-none"
              onPointerDown={follow}
              onPointerMove={follow}
              onPointerLeave={(event) => event.pointerType === "mouse" && setActiveDate(null)}
            />
          </div>
        </div>
      </div>

      <div className="mt-2 flex" aria-hidden>
        <div className="w-11 flex-none" />
        <div className="flex min-w-0 flex-1 justify-between px-0 text-[11px] text-faint sm:text-[12px]">
          <span>{dayMonthLabel(dates[0])}</span>
          {dates.length > 1 && <span>{dayMonthLabel(dates[dates.length - 1])}</span>}
        </div>
      </div>

      {isMulti && (
        <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[12.5px] text-muted">
          {series.map((item, index) => (
            <li key={item.id} className="flex items-center gap-2">
              <span aria-hidden className={cn("h-3 w-3 rounded-full border-[3px]", DOTS[index])} />
              {item.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
