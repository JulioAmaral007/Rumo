import { cn, formatCurrencyBRL, round2 } from "@/lib/utils";
import type { AssetSummary } from "@/types/asset";

import { CLASS_INFO, formatShareExact } from "./asset-format";

interface WealthRulerProps {
  assets: AssetSummary;
  savings: number;
}

/**
 * A régua do patrimônio: uma barra só com um pedaço para cada classe de ativo e para a reserva, e embaixo a legenda
 * com o valor e a fatia de cada um (a cor nunca fala sozinha).
 */
export function WealthRuler({ assets, savings }: WealthRulerProps) {
  const total = round2(assets.value + savings);
  const slices = [
    ...assets.groups.map(({ assetClass, value }) => ({
      id: assetClass,
      label: CLASS_INFO[assetClass].label,
      color: CLASS_INFO[assetClass].color,
      value,
    })),
    ...(savings > 0 ? [{ id: "savings", label: "Reserva de emergência", color: "bg-slice-rest", value: savings }] : []),
  ].filter((slice) => slice.value > 0);
  const savingsShare = total > 0 ? savings / total : 0;
  const description = slices.map((slice) => `${slice.label} ${formatShareExact(slice.value / total)}`).join(", ");

  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 className="text-[15px] font-semibold text-ink">Onde está o dinheiro</h2>
        <span className="text-[13px] text-muted">
          {formatShareExact(savingsShare)} na reserva · {formatShareExact(1 - savingsShare)} em ativos
        </span>
      </div>

      <div role="img" aria-label={`Distribuição: ${description}`} className="flex h-4 gap-[3px]">
        {slices.map((slice, index) => (
          <span
            key={slice.id}
            className={cn(
              "min-w-1.5 basis-0 rounded-[4px] motion-size",
              slice.color,
              index === 0 && "rounded-l-full",
              index === slices.length - 1 && "rounded-r-full"
            )}
            style={{ flexGrow: slice.value }}
          />
        ))}
      </div>

      <ul className="grid grid-cols-[repeat(auto-fit,minmax(130px,1fr))] gap-x-5 gap-y-4">
        {slices.map((slice) => (
          <li key={slice.id} className="flex flex-col gap-1">
            <span className="flex items-center gap-2 text-[13px] text-muted">
              <span className={cn("h-2.5 w-2.5 flex-none rounded-[3px]", slice.color)} aria-hidden />
              {slice.label}
            </span>
            <span className="money text-[18px] font-semibold text-ink">{formatCurrencyBRL(slice.value)}</span>
            <span className="text-[13px] text-muted">{formatShareExact(slice.value / total)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
