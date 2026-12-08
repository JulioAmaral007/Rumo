import { ArrowDownRight, ArrowUpRight, Briefcase, Coins, HandCoins, TrendingUp } from "lucide-react";

import { BigMoney } from "@/components/ui/big-money";
import { StatCard } from "@/components/ui/stat-card";
import { monthName } from "@/lib/month";
import { cn, formatCurrencyBRL, round2 } from "@/lib/utils";
import type { AssetSummary, ContributionSummary, DividendSummary } from "@/types/asset";
import type { MonthKey } from "@/types/month";

import { formatChange, formatSigned } from "./asset-format";

interface InvestmentsStatsProps {
  month: MonthKey;
  /** Sem dinheiro guardado ou sem ativos, os números dele ficam de fora, em vez de zerados. */
  hasSavings: boolean;
  hasAssets: boolean;
  /** O rendimento da reserva no mês, bruto. */
  monthYield: number;
  /** Os dias úteis do ciclo do mês. */
  workDays: number;
  assets: AssetSummary;
  isLoadingQuotes: boolean;
  dividends: DividendSummary;
  contributions: ContributionSummary;
  className?: string;
}

/** Os quatro números do mês, cada um num card: o que rende, o que vale, o que paga e o que se aportou. */
export function InvestmentsStats(props: InvestmentsStatsProps) {
  const { month, hasSavings, hasAssets, monthYield, workDays, assets, isLoadingQuotes, dividends, contributions } = props;
  const name = monthName(month);
  const isDown = assets.gain < 0;
  const Arrow = isDown ? ArrowDownRight : ArrowUpRight;
  const boughtNow = contributions.history.at(-1)?.bought ?? 0;

  return (
    <section
      aria-label="Números do mês"
      className={cn("grid grid-cols-[repeat(auto-fit,minmax(min(100%,230px),1fr))] gap-3 max-lg:sm:grid-cols-2 sm:gap-4", props.className)}
    >
      {hasSavings && (
        <StatCard label="Rendimento da reserva no mês" icon={TrendingUp} value={<BigMoney value={monthYield} />} unit="bruto">
          {workDays > 0 ? `Cerca de ${formatCurrencyBRL(round2(monthYield / workDays))} por dia útil` : "—"}
        </StatCard>
      )}
      {hasAssets && (
        <>
          <StatCard label="Ativos valem hoje" icon={Briefcase} value={<BigMoney value={assets.value} />}>
            {isLoadingQuotes ? (
              "Buscando cotações…"
            ) : assets.invested > 0 ? (
              <span className={cn("flex items-start gap-1.5", isDown ? "text-bad" : "text-good")}>
                <Arrow className="mt-0.5 h-3.5 w-3.5 flex-none" aria-hidden />
                <span className="money">
                  {formatSigned(assets.gain)} ({formatChange(assets.gain / assets.invested)}) sobre{" "}
                  {formatCurrencyBRL(assets.invested)} pagos
                </span>
              </span>
            ) : (
              "Nenhuma posição aberta"
            )}
          </StatCard>
          <StatCard label={`Proventos em ${name}`} icon={Coins} value={<BigMoney value={round2(dividends.received + dividends.upcoming)} />}>
            <span className="money">
              {formatCurrencyBRL(dividends.received)} recebido · {formatCurrencyBRL(dividends.upcoming)} a receber
            </span>
          </StatCard>
          <StatCard label={`Aportado em ${name}`} icon={HandCoins} value={<BigMoney value={boughtNow} />}>
            <span className="money">{formatCurrencyBRL(contributions.total)} nos últimos 12 meses</span>
          </StatCard>
        </>
      )}
    </section>
  );
}
