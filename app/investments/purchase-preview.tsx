import { ArrowRight } from "lucide-react";

import { cn, formatCurrencyBRL } from "@/lib/utils";
import { ASSET_CLASSES } from "@/schemas/asset.schema";
import type { AssetClass, WealthPreview } from "@/types/asset";

import { CLASS_INFO, formatShareExact, formatSigned } from "./asset-format";

/** O patrimônio de hoje, em pedaços: o valor de cada classe com posição e o guardado a CDI. */
export interface WealthSnapshot {
  classes: { assetClass: AssetClass; value: number }[];
  savings: number;
}

interface PurchasePreviewProps {
  assetClass: AssetClass;
  snapshot: WealthSnapshot;
  preview: WealthPreview;
  /** Quanto a compra custa; 0 enquanto a quantidade ou o preço não foram digitados. */
  total: number;
}

interface Slice {
  key: string;
  color: string;
  value: number;
  isNew: boolean;
}

/** As fatias da barra, na ordem das classes, com a compra como uma fatia listrada colada à da sua classe. */
function getSlices({ classes, savings }: WealthSnapshot, assetClass: AssetClass, total: number): Slice[] {
  const slices = ASSET_CLASSES.flatMap((current): Slice[] => {
    const value = classes.find((item) => item.assetClass === current)?.value ?? 0;
    const color = CLASS_INFO[current].color;
    return [
      { key: current, color, value, isNew: false },
      { key: `${current}-new`, color, value: current === assetClass ? total : 0, isNew: true },
    ];
  });
  return [...slices, { key: "savings", color: "bg-asset-reserve", value: savings, isNew: false }].filter((slice) => slice.value > 0);
}

/**
 * O efeito de uma compra no patrimônio, antes de salvar: o valor de antes e o de depois, a barra de onde está o
 * dinheiro já com a compra (listrada) e o peso que a classe passa a ter. No celular é só a linha do valor.
 */
export function PurchasePreview({ assetClass, snapshot, preview, total }: PurchasePreviewProps) {
  const { netWorthBefore, netWorthAfter, classShareBefore, classShareAfter } = preview;
  const hasTotal = total > 0;
  const slices = getSlices(snapshot, assetClass, total);
  const label = CLASS_INFO[assetClass].label;

  return (
    <section aria-label="Patrimônio depois da compra" className="rounded-[20px] bg-lime-soft p-4 ring-1 ring-inset ring-lime-line sm:p-5">
      {/* Celular: uma linha, como o resumo de um recibo. */}
      <p className="flex items-baseline justify-between gap-3 text-[13px] text-muted sm:hidden" aria-live="polite">
        <span>Patrimônio vai a</span>
        <span className="money text-[15px] font-semibold text-ink">
          {formatCurrencyBRL(netWorthAfter)}
          {hasTotal && <span className="ml-1.5 text-[12.5px] font-medium text-good">({formatSigned(total)})</span>}
        </span>
      </p>

      <div className="hidden flex-col gap-3 sm:flex">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <p className="eyebrow text-muted">Patrimônio depois da compra</p>
          {hasTotal && (
            <p className="text-[12.5px] text-muted">
              Total da compra: <strong className="money font-semibold text-ink">{formatCurrencyBRL(total)}</strong>
            </p>
          )}
        </div>

        <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5" aria-live="polite">
          {hasTotal && (
            <>
              <span className="money text-[14px] text-muted line-through">{formatCurrencyBRL(netWorthBefore)}</span>
              <ArrowRight className="h-4 w-4 flex-none text-muted" aria-hidden />
            </>
          )}
          <span className="money display text-[23px] text-ink">{formatCurrencyBRL(netWorthAfter)}</span>
          {hasTotal && (
            <span className="money rounded-full bg-lime px-2.5 py-0.5 text-[12px] font-semibold text-on-lime">
              {formatSigned(total)}
            </span>
          )}
        </p>

        {slices.length > 0 && (
          <div aria-hidden className="flex h-3.5 gap-[3px] overflow-hidden rounded-full">
            {slices.map((slice) => (
              <span
                key={slice.key}
                className={cn("min-w-1.5 basis-0 rounded-[4px] motion-size", slice.color, slice.isNew && "hatch-new")}
                style={{ flexGrow: slice.value }}
              />
            ))}
          </div>
        )}

        <p className="text-[12.5px] text-muted">
          {hasTotal ? (
            <>
              {label} passa a ser <strong className="font-semibold text-ink">{formatShareExact(classShareAfter)}</strong> do
              patrimônio
              {classShareBefore !== classShareAfter && ` (hoje ${formatShareExact(classShareBefore)})`}. A parte listrada é
              esta compra.
            </>
          ) : (
            <>Digite a quantidade e o preço para ver o que esta compra muda no patrimônio.</>
          )}
        </p>
      </div>
    </section>
  );
}
