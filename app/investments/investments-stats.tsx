import type { ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight, Briefcase, Scale } from "lucide-react";

import { BigMoney } from "@/components/ui/big-money";
import { StatCard } from "@/components/ui/stat-card";
import { monthLabel } from "@/lib/month";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import type { AssetSummary } from "@/types/asset";
import type { AssetPerformance, TaxEstimate } from "@/types/portfolio-analysis";

import { formatChange, formatShareExact, formatSigned } from "./asset-format";

interface InvestmentsStatsProps {
  assets: AssetSummary;
  performance: AssetPerformance;
  tax: TaxEstimate;
  isLoadingQuotes: boolean;
  /** O card do próximo aporte, que fica no meio da faixa; `null` sem ele. */
  next: ReactNode;
  className?: string;
}

/** "3 meses" ou "45 dias": o prazo que o número cobre. */
function describeSpan(days: number): string {
  if (days < 60) return `${days} ${days === 1 ? "dia" : "dias"}`;
  return `${Math.round(days / 30)} meses`;
}

/**
 * A faixa de números: quanto os ativos valem (com o ganho de preço e o imposto estimado de uma venda total), o
 * próximo aporte e como o dinheiro foi contra deixá-lo no CDI. O ganho aqui é só de preço: os proventos só entram se
 * você os anotou, e a comparação com o CDI diz isso.
 */
export function InvestmentsStats({ assets, performance, tax, isLoadingQuotes, next, className }: InvestmentsStatsProps) {
  const { difference, cdiGain, annualReturn, annualCdi, days, firstDate } = performance;
  const isDown = assets.gain < 0;
  const Arrow = isDown ? ArrowDownRight : ArrowUpRight;
  const loading = "Buscando cotações…";
  const isAhead = difference >= 0;

  return (
    <section
      aria-label="Números dos ativos"
      className={cn("grid grid-cols-[repeat(auto-fit,minmax(min(100%,230px),1fr))] gap-3 max-lg:sm:grid-cols-2 sm:gap-4", className)}
    >
      <StatCard label="Ativos valem hoje" icon={Briefcase} value={<BigMoney value={assets.value} />}>
        {isLoadingQuotes ? (
          loading
        ) : assets.invested > 0 ? (
          <>
            <span className={cn("flex items-start gap-1.5", isDown ? "text-bad" : "text-good")}>
              <Arrow className="mt-0.5 h-3.5 w-3.5 flex-none" aria-hidden />
              <span className="money">
                {formatSigned(assets.gain)} ({formatChange(assets.gain / assets.invested)}) sobre{" "}
                {formatCurrencyBRL(assets.invested)} pagos
              </span>
            </span>
            {tax.total > 0 && (
              <span className="money mt-1 block">
                Depois do IR, se vendesse tudo hoje: {formatSigned(assets.gain - tax.total)} (IR estimado de{" "}
                {formatCurrencyBRL(tax.total)})
              </span>
            )}
          </>
        ) : (
          "Nenhuma posição aberta"
        )}
      </StatCard>

      {next}

      <StatCard
        label="Contra o CDI"
        icon={Scale}
        value={formatSigned(difference)}
        unit={isAhead ? "à frente do CDI" : "atrás do CDI"}
      >
        {isLoadingQuotes ? (
          loading
        ) : firstDate === null ? (
          "Sem compras para comparar."
        ) : annualReturn !== null ? (
          <span className="money">
            Seu dinheiro rendeu {formatShareExact(annualReturn)} ao ano; o CDI, {formatShareExact(annualCdi)}. Conta os
            proventos que você anotou.
          </span>
        ) : (
          <span className="money">
            Em {describeSpan(days)} (desde {monthLabel(firstDate.slice(0, 7))}), o mesmo dinheiro no CDI daria{" "}
            {formatSigned(cdiGain)}. Prazo curto para anualizar. Conta os proventos que você anotou.
          </span>
        )}
      </StatCard>
    </section>
  );
}
