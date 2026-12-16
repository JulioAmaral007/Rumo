import type { PassiveCoverage as PassiveCoverageData } from "@/types/overview";

import { formatShareExact } from "./asset-format";

interface PassiveCoverageProps {
  coverage: PassiveCoverageData;
  /** O que vale para a lista de pagamentos (data-com, valores brutos), no pé da caixa. */
  note: string;
}

/**
 * Quanto dos gastos fixos do mês os proventos já pagos cobrem (a média mensal contra o que os fixos custam), com a
 * nota da lista embaixo. O número passa de 100% quando é o caso.
 */
export function PassiveCoverage({ coverage, note }: PassiveCoverageProps) {
  const { share } = coverage;
  if (share === null) return <p className="text-[12px] leading-snug text-muted">{note}</p>;

  return (
    <div className="rounded-2xl bg-sunken px-4 py-3.5">
      <p className="text-[13px] text-muted">Os proventos cobrem</p>
      <p className="mt-1 flex items-baseline gap-2 text-[13px] text-muted">
        <span className="display text-[26px] leading-none text-ink">{formatShareExact(share)}</span>
        <span className="font-medium">dos fixos</span>
      </p>
      <p className="mt-2 text-[12px] leading-snug text-muted">{note}</p>
    </div>
  );
}
