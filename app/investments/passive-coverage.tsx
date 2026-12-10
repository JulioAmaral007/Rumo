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
    // Compacto (owner's request): o rótulo e o número na mesma linha, barra fina e texto de 12px.
    <div className="rounded-2xl bg-sunken px-4 py-3">
      <p className="flex items-baseline gap-2 text-[13px] text-muted">
        <span className="sr-only">Os proventos cobrem</span>
        <span className="display text-[26px] leading-none text-ink">{formatShareExact(share)}</span>
        <span className="font-medium">dos gastos fixos</span>
      </p>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line" aria-hidden>
        <span
          className="block h-full rounded-full bg-lime motion-size"
          // Uma cobertura pequena ainda aparece na barra.
          style={{ width: `${Math.max(Math.min(share, 1) * 100, 1)}%` }}
        />
      </div>
      <p className="mt-1.5 text-[12px] leading-snug text-muted">
        Média de <strong className="money font-semibold text-ink">{formatCurrencyBRL(monthlyAverage)}</strong> por mês
        em {monthsCounted} {monthsCounted === 1 ? "mês" : "meses"}, contra{" "}
        <strong className="money font-semibold text-ink">{formatCurrencyBRL(fixedMonthly)}</strong> de fixos.
        {monthsCounted < FEW_MONTHS && " Ainda são poucos meses: a média oscila bastante."}
      </p>
    </div>
  );
}
