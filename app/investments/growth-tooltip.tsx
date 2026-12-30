import { monthLabel } from "@/lib/month";
import { capitalize, cn, formatCurrencyBRL } from "@/lib/utils";
import { getKindValue } from "@/services/wealth-history.service";
import type { WealthPoint } from "@/types/portfolio-analysis";

import { LineKey } from "./line-key";
import { type Kind, KIND_LABELS, type LineId } from "./wealth-kinds";

/** Largura fixa, para o quadro saber quanto espaço precisa de cada lado do cursor. */
const WIDTH = "14rem";
const GAP = "18px";

interface GrowthTooltipProps {
  point: WealthPoint;
  /** Vazio quando o gráfico tem uma linha só: aí o total já diz tudo. */
  kinds: readonly Kind[];
  /** Quanto mudou no mês, já escrito. */
  change: string;
  highlighted: LineId | null;
  /** Onde está o mês, em % da largura do gráfico. */
  x: number;
  className?: string;
}

/**
 * Os valores do mês ao lado do mouse. Fica sempre do lado com mais espaço, sem tapar o mês apontado, e lista os tipos na
 * ordem em que as linhas aparecem, da mais alta para a mais baixa. Só no mouse: no toque o dedo taparia o quadro.
 */
export function GrowthTooltip({ point, kinds, change, highlighted, x, className }: GrowthTooltipProps) {
  const rows = kinds
    .map((kind) => ({ kind, value: getKindValue(point, kind) }))
    .filter(({ value }) => value > 0)
    .sort((a, b) => b.value - a.value);
  // Numa janela estreita não cabe de lado nenhum: encosta na borda em vez de sair do card.
  const left = x < 50 ? `min(calc(${x}% + ${GAP}), calc(100% - ${WIDTH}))` : `max(0px, calc(${x}% - ${WIDTH} - ${GAP}))`;

  return (
    <div
      aria-hidden
      className={cn("pointer-events-none absolute top-0 z-10 rounded-[18px] border border-line bg-surface p-3 shadow-pop", className)}
      style={{ left, width: WIDTH }}
    >
      <div className="px-1.5 pb-1">
        <p className="text-[13px] text-muted">{capitalize(monthLabel(point.month))}</p>
        <p className="money text-[19px] leading-tight font-bold text-ink">{formatCurrencyBRL(point.total)}</p>
        <p className="money text-[13px] text-muted">No mês: {change}</p>
      </div>
      {rows.length > 0 && (
        <ul className="mt-1 border-t border-line pt-1.5">
          {rows.map(({ kind, value }) => (
            <li
              key={kind}
              className={cn("flex items-center gap-2 rounded-lg px-1.5 py-1 text-[13px]", kind === highlighted && "bg-raised font-bold")}
            >
              <LineKey kind={kind} />
              <span className={cn("min-w-0 flex-1", kind === highlighted ? "text-ink" : "text-muted")}>{KIND_LABELS[kind]}</span>
              <span className="money font-semibold text-ink">{formatCurrencyBRL(value)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
