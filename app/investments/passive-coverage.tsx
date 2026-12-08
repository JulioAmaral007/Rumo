import { formatCurrencyBRL } from "@/lib/utils";
import type { PassiveCoverage as PassiveCoverageData } from "@/types/overview";

import { formatShareExact } from "./asset-format";

/** Abaixo disto a média ainda oscila demais para dizer muito: a linha avisa. */
const FEW_MONTHS = 3;

/**
 * Quanto dos gastos fixos do mês os proventos já pagos cobrem: a média mensal contra o que os fixos custam. A barra
 * para em 100%; o número escrito passa disso.
 */
export function PassiveCoverage({ coverage }: { coverage: PassiveCoverageData }) {
  const { share, monthlyAverage, monthsCounted, fixedMonthly } = coverage;
  if (share === null) return null;

  return (
    <div className="rounded-2xl bg-sunken p-[18px]">
      <p className="text-[13px] text-muted">Os proventos cobrem</p>
      <p className="display mt-0.5 text-[clamp(28px,3vw,38px)] leading-tight text-ink">
        {formatShareExact(share)}
        <span className="ml-2 text-[0.42em] font-medium tracking-normal text-muted">dos gastos fixos</span>
      </p>
      <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-line" aria-hidden>
        <span
          className="block h-full rounded-full bg-lime motion-size"
          // Uma cobertura pequena ainda aparece na barra.
          style={{ width: `${Math.max(Math.min(share, 1) * 100, 1)}%` }}
        />
      </div>
      <p className="mt-2 text-[13px] text-muted">
        Média de <strong className="money font-semibold text-ink">{formatCurrencyBRL(monthlyAverage)}</strong> por mês
        em {monthsCounted} {monthsCounted === 1 ? "mês" : "meses"}, contra{" "}
        <strong className="money font-semibold text-ink">{formatCurrencyBRL(fixedMonthly)}</strong> de fixos.
        {monthsCounted < FEW_MONTHS && " Ainda são poucos meses: a média oscila bastante."}
      </p>
    </div>
  );
}
