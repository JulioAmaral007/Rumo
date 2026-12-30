import { useState } from "react";
import { PackageCheck } from "lucide-react";

import { cn, formatCurrencyBRL } from "@/lib/utils";
import type { Asset } from "@/types/asset";
import type { AssetResults, ResultTotal } from "@/types/portfolio-analysis";

import { CLASS_INFO, formatSigned } from "./asset-format";
import { NarrowDividends, NarrowResult, PriceCell, ResultCells, ROW_GRID, ShareCell } from "./asset-result-cells";
import { FoldButton, FoldPanel } from "./fold";

function SoldRow({ asset, result, isLoading, onOpen }: { asset: Asset; result: ResultTotal; isLoading: boolean; onOpen: (id: string) => void }) {
  const bought = `Comprou ${formatCurrencyBRL(result.bought)}`;
  return (
    <li className="border-t border-line">
      <button
        type="button"
        onClick={() => onOpen(asset.id)}
        title="Ver e editar"
        className={cn(ROW_GRID, "min-h-[52px] w-full cursor-pointer py-2 text-left transition-colors hover:bg-sunken")}
      >
        <span className="flex min-w-0 items-center gap-3">
          <span aria-hidden className={cn("size-2.5 flex-none rounded-[3px]", CLASS_INFO[asset.assetClass].color)} />
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-[15px] font-bold text-ink">{asset.ticker}</span>
            <span className="money text-[12.5px] text-muted @4xl:hidden">{bought}</span>
            <NarrowDividends result={result} isLoading={isLoading} />
          </span>
        </span>
        <span className="money hidden text-[15px] text-muted @4xl:block">{bought}</span>
        <PriceCell />
        {/* Não vale mais nada: a coluna do valor fica vazia. */}
        <span className="text-right">
          <NarrowResult result={result} isLoading={isLoading} />
        </span>
        <ShareCell />
        <ResultCells result={result} isLoading={isLoading} />
        <span className="sr-only">, vendido, ver e editar</span>
      </button>
    </li>
  );
}

interface SoldAssetsProps {
  /** Já vendidos por inteiro. */
  assets: Asset[];
  results: AssetResults;
  isLoading: boolean;
  onOpen: (id: string) => void;
}

/** Os ativos vendidos e o que cada um deixou, do maior resultado ao menor. Começa fechado: é história, não carteira. */
export function SoldAssets({ assets, results, isLoading, onOpen }: SoldAssetsProps) {
  const [isCollapsed, setIsCollapsed] = useState(true);
  const rows = assets
    .flatMap((asset) => {
      const result = results.byId.get(asset.id);
      return result ? [{ asset, result }] : [];
    })
    .sort((a, b) => b.result.total - a.result.total);
  const { total } = results.closed;

  return (
    <section className="border-t border-line pt-2">
      <h3 className="flex min-h-11 items-center gap-2 text-[14px] font-semibold text-muted">
        <PackageCheck className="h-[18px] w-[18px] flex-none" aria-hidden />
        <span className="min-w-0 leading-tight text-ink">Vendidos</span>
        <FoldButton
          isCollapsed={isCollapsed}
          subject="Vendidos"
          count={assets.length}
          unit={["ativo", "ativos"]}
          onToggle={() => setIsCollapsed((current) => !current)}
        />
        <span className="money font-medium">{assets.length}</span>
        <span className="flex-1" />
        <span className={cn("money flex-none text-right", total < 0 ? "text-bad" : "text-good")}>
          {isLoading ? <span className="text-faint">–</span> : <>Deixaram {formatSigned(total)}</>}
        </span>
      </h3>
      <FoldPanel isCollapsed={isCollapsed}>
        <ul>
          {rows.map(({ asset, result }) => (
            <SoldRow key={asset.id} asset={asset} result={result} isLoading={isLoading} onOpen={onOpen} />
          ))}
        </ul>
      </FoldPanel>
    </section>
  );
}
