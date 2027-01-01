"use client";

import { memo, useMemo, useState } from "react";
import { ChartPie, ChevronRight } from "lucide-react";

import { Card } from "@/components/ui/card";
import { CardTitle } from "@/components/ui/card-title";
import { Select } from "@/components/ui/select";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import { getMixSlices } from "@/services/portfolio-mix.service";
import type { AssetClass, AssetSummary } from "@/types/asset";
import type { MixSlice } from "@/types/portfolio-analysis";

import { formatShareExact } from "./asset-format";
import { MixDonut } from "./mix-donut";
import { ResultFigures, type ResultFiguresProps } from "./result-figures";
import { getKindOptions, getSliceColor, KIND_LABELS, KIND_PLACES } from "./wealth-kinds";

type MixFilter = AssetClass | "all";

function nameOf({ kind, ticker, count }: MixSlice): string {
  if (kind === "rest") return `Outros ${count}`;
  return ticker ?? KIND_LABELS[kind];
}

function describeTitle(slices: MixSlice[], filter: MixFilter): string {
  const [first] = slices;
  if (!first) return "Sua carteira";
  if (filter !== "all") return slices.length === 1 ? `Só ${nameOf(first)} ${KIND_PLACES[filter]}` : `${nameOf(first)} é o que mais pesa ${KIND_PLACES[filter]}`;
  if (first.kind === "rest") return "Sua carteira";
  const place = KIND_PLACES[first.kind];
  if (slices.length === 1) return `Todo o seu dinheiro está ${place}`;
  return first.share > 0.5 ? `Mais da metade está ${place}` : `A maior parte está ${place}`;
}

interface MixCardProps extends ResultFiguresProps {
  assets: AssetSummary;
  /** O dinheiro guardado a CDI, estimado no mês do calendário. */
  savings: number;
  onOpenAsset: (id: string) => void;
  onOpenReserve: () => void;
  className?: string;
  ref?: React.Ref<HTMLElement>;
}

/**
 * O card lima da página. Onde o patrimônio de hoje está: um anel por tipo e, escolhendo um tipo, por ativo. A lista é a legenda e o caminho:
 * tocar num tipo abre os ativos dele; num ativo ou na reserva, a edição. Embaixo, o que os investimentos já deram.
 */
export const MixCard = memo(function MixCard(props: MixCardProps) {
  const { assets, savings, onOpenAsset, onOpenReserve, className, ref } = props;
  const { figures, reserveYield, isLoadingPrices, isLoadingDividends } = props;
  const [picked, setPicked] = useState<MixFilter>("all");
  const [activeId, setActiveId] = useState<string | null>(null);
  const options = useMemo(() => getKindOptions(assets.groups.map((group) => group.assetClass)), [assets.groups]);
  // O último ativo de um tipo pode ser vendido com ele escolhido.
  const filter = options.some((option) => option.value === picked) ? picked : "all";
  const slices = useMemo(() => getMixSlices(assets, savings, filter), [assets, savings, filter]);

  function pick(value: MixFilter) {
    setActiveId(null);
    setPicked(value);
  }

  function open({ id, kind, ticker }: MixSlice) {
    if (kind === "reserve") onOpenReserve();
    else if (ticker !== null) onOpenAsset(id);
    else if (kind !== "rest") pick(kind);
  }

  return (
    <Card ref={ref} id="carteira" className={cn("lime-scope @container flex flex-col gap-5 bg-lime text-ink", className)}>
      <CardTitle
        icon={ChartPie}
        title={describeTitle(slices, filter)}
        aside={
          options.length > 1 && (
            <div className="w-full @md:w-[11.5rem]">
              <Select
                aria-label="Tipo de investimento na carteira"
                value={filter}
                options={options}
                onChange={(value) => pick(options.find((option) => option.value === value)?.value ?? "all")}
              />
            </div>
          )
        }
      />

      <div className="flex flex-1 flex-col items-center justify-center gap-5 @md:flex-row lg:flex-row lg:gap-4">
        <MixDonut slices={slices} activeId={activeId} onActiveChange={setActiveId} nameOf={nameOf} />
        <ul className="w-full min-w-0 @md:flex-1 lg:flex-1">
          {slices.map((slice, index) => {
            const row = (
              <>
                <span
                  aria-hidden
                  className="h-3 w-3 flex-none rounded-[4px]"
                  style={{ background: getSliceColor(slice, index, slices.length) }}
                />
                <span className="min-w-0 flex-1 truncate text-[14px] text-ink">{nameOf(slice)}</span>
                <span className="money flex-none text-[13px] text-muted lg:@max-md:hidden">{formatCurrencyBRL(slice.value)}</span>
                <strong className="money w-12 flex-none text-right text-[14px] font-semibold text-ink">{formatShareExact(slice.share)}</strong>
              </>
            );
            const rowClass = "flex min-h-11 w-full items-center gap-2.5 rounded-[12px] px-2 text-left lg:min-h-8 lg:gap-2 lg:px-1.5 lg:@max-xs:px-0";
            const isActive = activeId === slice.id;
            return (
              <li key={slice.id}>
                {slice.kind === "rest" ? (
                  <div className={cn(rowClass, "pr-[26px]")}>{row}</div>
                ) : (
                  <button
                    type="button"
                    onClick={() => open(slice)}
                    onPointerEnter={() => setActiveId(slice.id)}
                    onPointerLeave={() => setActiveId(null)}
                    onFocus={() => setActiveId(slice.id)}
                    onBlur={() => setActiveId(null)}
                    className={cn(rowClass, "cursor-pointer transition-colors", isActive && "bg-sunken")}
                  >
                    {row}
                    <ChevronRight className="-ml-1.5 h-4 w-4 flex-none text-faint lg:@max-xs:hidden" aria-hidden />
                    <span className="sr-only">
                      {slice.ticker === null && slice.kind !== "reserve" ? ", ver os ativos" : ", ver e editar"}
                    </span>
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      {assets.groups.length > 0 && (
        <ResultFigures
          figures={figures}
          reserveYield={reserveYield}
          isLoadingPrices={isLoadingPrices}
          isLoadingDividends={isLoadingDividends}
        />
      )}

    </Card>
  );
});
