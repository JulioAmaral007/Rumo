import { useMemo } from "react";

import { SegmentedControl } from "@/components/ui/segmented-control";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import type { IslandId } from "@/types/investment-map";

import { formatWholeReais } from "./asset-format";
import { ISLAND_INFO } from "./island-info";

interface ContributionPickerProps {
  /** Os aportes a experimentar, sem o zero. */
  options: readonly number[];
  amount: number;
  target: IslandId;
  hasArrived: boolean;
  onChange: (amount: number) => void;
  className?: string;
  ref?: React.Ref<HTMLDivElement>;
}

/** "E se eu aportar": quanto o barco leva para a ilha escolhida. Só uma experiência: nada é gravado. */
export function ContributionPicker({ options, amount, target, hasArrived, onChange, className, ref }: ContributionPickerProps) {
  const choices = useMemo(
    () => [
      { value: 0, label: "Nada" },
      ...options.map((value) => ({ value, label: formatWholeReais(value), title: formatCurrencyBRL(value) })),
    ],
    [options]
  );
  const { place } = ISLAND_INFO[target];
  return (
    <div
      ref={ref}
      className={cn("flex flex-wrap items-center justify-between gap-x-5 gap-y-2.5 rounded-[24px] bg-surface py-3 pr-3 pl-5 shadow-float", className)}
    >
      {/* Largura para a frase mais comprida: a pílula não pode crescer sobre as ilhas quando o barco chega. */}
      <p className="flex flex-col leading-[1.3] xl:min-w-[14.75rem]">
        <strong className="text-[15px] font-bold text-ink">E se eu aportar</strong>
        <span role="status" className="text-[13px] text-muted">
          {amount === 0 ? "O barco espera no porto" : hasArrived ? `O barco chegou à ilha ${place}` : `A caminho da ilha ${place}`}
        </span>
      </p>
      <SegmentedControl options={choices} value={amount} onChange={onChange} aria-label="Valor do aporte a experimentar" />
    </div>
  );
}
