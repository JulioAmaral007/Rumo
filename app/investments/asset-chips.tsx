"use client";

import { Check } from "lucide-react";

import { cn } from "@/lib/utils";
import type { Asset } from "@/types/asset";

import { CLASS_ICONS } from "./asset-icons";
import { describeAssetClass } from "./asset-format";

interface AssetChipsProps {
  assets: Asset[];
  /** O `id` do ativo escolhido. */
  value: string;
  onChange: (id: string) => void;
  /** Os que ganham o "✓", como os que já têm valor anotado. */
  isMarked: (asset: Asset) => boolean;
  /** Para o leitor de tela: o que o "✓" quer dizer. */
  markLabel: string;
}

/**
 * Os ativos como pílulas, uma escolhida. Quebram de linha em vez de rolar para o lado, e passando de três linhas a
 * lista rola sozinha (é a carteira toda, que cresce).
 */
export function AssetChips({ assets, value, onChange, isMarked, markLabel }: AssetChipsProps) {
  return (
    <div role="radiogroup" aria-label="Ativo" className="scroll-pill -mr-1 flex max-h-[9.5rem] flex-wrap gap-2 overflow-y-auto pr-1">
      {assets.map((asset) => {
        const selected = asset.id === value;
        const marked = isMarked(asset);
        // O ícone da classe diz o que é o ativo (ação, FII, cripto…) sem ler o código; o leitor de tela ouve o nome dela.
        const ClassIcon = CLASS_ICONS[asset.assetClass];
        return (
          <button
            key={asset.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(asset.id)}
            className={cn(
              "flex h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-full pr-4 pl-3.5 text-[14px] font-semibold ring-1 ring-inset transition-[background-color,color,box-shadow,transform] active:scale-[0.97]",
              selected ? "bg-ink text-on-ink ring-ink" : "bg-sunken text-ink ring-line hover:bg-raised"
            )}
          >
            <ClassIcon className={cn("h-4 w-4 flex-none", selected ? "text-on-ink-accent" : "text-muted")} aria-hidden />
            <span className="sr-only">{describeAssetClass(asset)}: </span>
            {asset.ticker}
            {marked && (
              <>
                <Check className={cn("h-3.5 w-3.5 flex-none", selected ? "text-on-ink-accent" : "text-good")} aria-hidden />
                <span className="sr-only">({markLabel})</span>
              </>
            )}
          </button>
        );
      })}
    </div>
  );
}
