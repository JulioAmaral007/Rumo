import { cn, formatCurrencyBRL } from "@/lib/utils";
import type { MixSlice } from "@/types/portfolio-analysis";

import { formatShareExact } from "./asset-format";
import { getSliceColor } from "./wealth-kinds";

const RADIUS = 49;
const THICKNESS = 19;
/** O respiro entre as fatias, em % da volta. */
const GAP = 0.7;
/** Uma fatia mínima ainda precisa aparecer. */
const MIN_ARC = 0.6;

interface MixDonutProps {
  slices: MixSlice[];
  /** A fatia apontada, no anel ou na lista; `null` sem nenhuma. */
  activeId: string | null;
  onActiveChange: (id: string | null) => void;
  /** O nome de cada fatia, como na lista. */
  nameOf: (slice: MixSlice) => string;
}

/** O anel, com a fatia apontada (ou o total) escrita no meio. Para o leitor de tela, a lista ao lado diz tudo. */
export function MixDonut({ slices, activeId, onActiveChange, nameOf }: MixDonutProps) {
  const active = slices.find((slice) => slice.id === activeId) ?? null;
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);
  const gap = slices.length > 1 ? GAP : 0;

  return (
    <div aria-hidden className="relative aspect-square w-full max-w-[200px] flex-none lg:w-[42%]">
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
        {slices.map((slice, index) => {
          const start = slices.slice(0, index).reduce((sum, item) => sum + item.share, 0) * 100;
          const arc = Math.max(slice.share * 100 - gap, MIN_ARC);
          return (
            <circle
              key={slice.id}
              cx="60"
              cy="60"
              r={RADIUS}
              pathLength={100}
              fill="none"
              strokeWidth={THICKNESS}
              strokeDasharray={`${arc} ${100 - arc}`}
              strokeDashoffset={-start}
              style={{ stroke: getSliceColor(slice, index, slices.length) }}
              className={cn("transition-opacity", active && active.id !== slice.id && "opacity-35")}
              onPointerEnter={() => onActiveChange(slice.id)}
              onPointerLeave={(event) => event.pointerType === "mouse" && onActiveChange(null)}
            />
          );
        })}
      </svg>
      <div className="pointer-events-none absolute inset-[18%] flex flex-col items-center justify-center text-center">
        <span className="max-w-full truncate text-[12px] text-muted lg:@max-xs:text-[11px]">{active ? nameOf(active) : "Total"}</span>
        <span className="money text-[16px] font-bold tracking-[-0.03em] text-ink lg:@max-xs:text-[12px]">{formatCurrencyBRL(active?.value ?? total)}</span>
        {active && <span className="text-[13px] font-semibold text-muted lg:@max-xs:text-[11px]">{formatShareExact(active.share)}</span>}
      </div>
    </div>
  );
}
