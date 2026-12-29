import { cn, formatCurrencyBRL } from "@/lib/utils";
import type { PortfolioFigures } from "@/types/portfolio-analysis";

import { formatChange, formatSigned } from "./asset-format";

/** Enquanto as cotações ou os proventos não chegam: zero pareceria um resultado. */
const PENDING = "–";

/** Ganho e perda têm sinal escrito além da cor. */
const toneOf = (value: number) => (value < 0 ? "text-bad" : value > 0 ? "text-good" : "text-ink");

function Figure({ label, value, detail, className }: { label: string; value: string; detail?: string; className?: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <dt className="text-[13px] text-muted">{label}</dt>
      <dd className={cn("money text-[17px] font-bold text-ink", className)}>{value}</dd>
      {/* No notebook estreito, o card tem altura fixa e a explicação não cabe. */}
      {detail && <dd className="money text-[12.5px] text-faint lg:@max-xs:hidden">{detail}</dd>}
    </div>
  );
}

export interface ResultFiguresProps {
  figures: PortfolioFigures;
  /** O que a reserva rende no mês do calendário, bruto. */
  reserveYield: number;
  /** Primeira busca das cotações: sem elas, o ganho seria zero por falta de preço. */
  isLoadingPrices: boolean;
  isLoadingDividends: boolean;
}

/** Quanto foi investido e o que isso já deu, em seis números, sempre os de hoje. */
export function ResultFigures({ figures, reserveYield, isLoadingPrices, isLoadingDividends }: ResultFiguresProps) {
  const { invested, profit, capitalGain, dividends, yearDividends, returnShare, annualReturn } = figures;
  const isLoading = isLoadingPrices || isLoadingDividends;
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-3.5 border-t border-line pt-4">
      <Figure label="Valor investido" value={formatCurrencyBRL(invested)} />
      <Figure
        label={!isLoading && profit < 0 ? "Prejuízo total" : "Lucro total"}
        value={isLoading ? PENDING : formatSigned(profit)}
        className={isLoading ? undefined : toneOf(profit)}
      />
      <Figure
        label="Ganho de capital"
        value={isLoadingPrices ? PENDING : formatSigned(capitalGain)}
        detail="com o que já vendeu"
        className={isLoadingPrices ? undefined : toneOf(capitalGain)}
      />
      <Figure
        label="Proventos em 12 meses"
        value={isLoadingDividends ? PENDING : formatCurrencyBRL(yearDividends)}
        detail={isLoadingDividends ? "buscando na B3" : `${formatCurrencyBRL(dividends)} desde o começo`}
      />
      <Figure
        label="Rentabilidade"
        value={isLoading ? PENDING : formatChange(returnShare)}
        detail={annualReturn === null ? "por ano, após 6 meses" : isLoading ? "dos ativos" : `${formatChange(annualReturn)} ao ano`}
        className={isLoading ? undefined : toneOf(returnShare)}
      />
      <Figure label="A reserva rende" value={formatCurrencyBRL(reserveYield)} detail="no mês, bruto, pelo CDI" />
    </dl>
  );
}
