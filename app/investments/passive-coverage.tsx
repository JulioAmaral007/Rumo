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
      {/* "Já recebidos" e "na média do mês" separam este número do de "Viver de renda", que conta o patrimônio todo. */}
      <p className="text-[13px] text-muted">Os proventos já recebidos cobrem</p>
      <p className="mt-1 flex flex-wrap items-baseline gap-x-2 text-[13px] text-muted">
        <span className="display text-[26px] leading-none text-ink">{formatShareExact(share)}</span>
        <span className="font-medium">dos fixos, na média do mês</span>
      </p>
      <p className="mt-2 text-[12px] leading-snug text-muted">{note}</p>
    </div>
  );
}
