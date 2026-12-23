"use client";

import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

import { monthColumns } from "../_dashboard/chart-parts";
import { useScrub } from "../_dashboard/use-scrub";

export interface MiniBarColumn {
  key: string;
  /** O nome embaixo da coluna ("dez"). */
  label: string;
  /** O que o leitor de tela diz da coluna. */
  description: string;
  /** Do chão para cima; cada pedaço é um valor com a sua cor. */
  segments: { value: number; className: string }[];
}

interface MiniBarsProps {
  title: string;
  columns: MiniBarColumn[];
  /** A coluna que o card trata como a do mês escolhido: o nome dela fica em negrito. */
  selectedIndex: number;
  /** A leitura ao lado do título: da coluna apontada, ou `null` em repouso. */
  readout: (index: number | null) => ReactNode;
  /** O valor da altura cheia; sem ele vale o maior total. Com uma meta, é o degrau dela que a barra alcança. */
  scaleMax?: number;
  /** Linhas tracejadas atravessando as barras, na altura de cada valor. */
  markers?: number[];
  /** A altura da área das barras, em pixels. */
  height?: number;
  className?: string;
}

/**
 * Barras pequenas, uma por mês, sem eixo: a leitura (arrastar no celular, passar o mouse) aparece ao lado do título,
 * num lugar fixo. As colunas são botões, então o teclado também chega nelas. Todas na mesma escala.
 */
export function MiniBars({ title, columns, selectedIndex, readout, scaleMax, markers = [], height = 72, className }: MiniBarsProps) {
  const count = columns.length;
  const scrub = useScrub(count);
  const totals = columns.map((column) => column.segments.reduce((sum, segment) => sum + segment.value, 0));
  const max = scaleMax ?? Math.max(...totals, 0);

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h3 className="text-[14px] font-semibold text-ink">{title}</h3>
        <span className="money text-[12.5px] text-muted" aria-live="off">
          {readout(scrub.index)}
        </span>
      </div>

      <div className="grid touch-pan-y select-none gap-x-1" style={monthColumns(count)} {...scrub.handlers}>
        {columns.map((column, index) => (
          <button
            key={column.key}
            type="button"
            aria-label={column.description}
            onFocus={(event) => event.target.matches(":focus-visible") && scrub.setIndex(index)}
            className={cn(
              "flex min-w-0 cursor-default flex-col items-center gap-1.5 rounded-[8px] px-px pt-1 pb-1.5",
              scrub.index === index && "bg-ink/[0.06]"
            )}
          >
            <span className="relative flex w-full items-end justify-center" style={{ height }} aria-hidden>
              {markers.map((marker) => (
                <span
                  key={marker}
                  className="absolute inset-x-0 border-t border-dashed border-ink/45"
                  style={{ bottom: `${Math.min(100, (marker / max) * 100)}%` }}
                />
              ))}
              <span
                className={cn(
                  "flex w-full max-w-9 flex-col-reverse gap-0.5 overflow-hidden rounded-t-[4px] rounded-b-[2px] motion-size",
                  totals[index] === 0 && "bg-line"
                )}
                // Um mês sem nada ainda mostra um traço no chão; com valor, a barra nunca some por ser pequena.
                style={{ height: totals[index] > 0 && max > 0 ? `max(${Math.min(100, (totals[index] / max) * 100)}%, 3px)` : "2px" }}
              >
                {column.segments.map((segment, position) =>
                  segment.value > 0 ? (
                    <span
                      key={position}
                      className={cn("min-h-0 basis-0 motion-size", segment.className)}
                      style={{ flexGrow: segment.value }}
                    />
                  ) : null
                )}
              </span>
            </span>
            <span
              aria-hidden
              className={cn("text-[11px] text-muted", index === selectedIndex && "font-bold text-ink")}
            >
              {column.label}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
