"use client";

import { memo } from "react";
import { Plus, Wallet } from "lucide-react";

import { BigMoney } from "@/components/ui/big-money";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { monthName } from "@/lib/month";
import { cn, formatCurrencyBRL, round2 } from "@/lib/utils";
import type { AssetSummary, ContributionSummary } from "@/types/asset";
import type { Inflation } from "@/types/economy";
import type { PortfolioSummary, YieldPoint } from "@/types/investment";
import type { MonthKey } from "@/types/month";

import { CLASS_INFO, formatShareExact } from "./asset-format";
import { WealthTreemap } from "./wealth-treemap";

interface InvestmentsHeroProps {
  month: MonthKey;
  /** O mês do calendário, o padrão do app. */
  currentMonth: MonthKey;
  assets: AssetSummary;
  /** O dinheiro guardado a CDI, estimado no mês do calendário. */
  reserve: PortfolioSummary;
  /** Os próximos 12 meses da reserva, no último. */
  reserveProjection: YieldPoint | null;
  /** O IPCA de 12 meses, do Banco Central. */
  inflation: Inflation | null;
  /** As compras e vendas de ativos nos 12 meses até o mês escolhido (o último é ele). */
  contributions: ContributionSummary;
  onOpenAsset: (id: string) => void;
  onOpenReserve: () => void;
  onAdd: () => void;
  className?: string;
}

/** A partir de quantos meses seguidos com compra a frase menciona a sequência. */
const STREAK_TO_MENTION = 3;

/** O aporte do mês escolhido numa linha: o quanto se comprou, a sequência e a sobra das vendas. */
function describeContribution(month: MonthKey, isPast: boolean, contributions: ContributionSummary): string {
  const ofMonth = contributions.history[contributions.history.length - 1];
  const bought = ofMonth?.bought ?? 0;
  const sold = ofMonth?.sold ?? 0;
  const name = monthName(month);
  const soldText = sold > 0 ? ` Vendeu ${formatCurrencyBRL(sold)}.` : "";
  if (bought <= 0) return `Nenhuma compra de ativo em ${name}${isPast ? "" : " até agora"}.${soldText}`;
  const streak = contributions.streak >= STREAK_TO_MENTION ? ` São ${contributions.streak} meses seguidos com aporte.` : "";
  return `Em ${name} você aportou ${formatCurrencyBRL(bought)} em ativos.${soldText}${streak}`;
}

function ShareFigure({ label, share }: { label: string; share: number }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-[13px] text-muted">{label}</span>
      <span className="text-[19px] font-bold tracking-[-0.02em] text-ink">{formatShareExact(share)}</span>
    </div>
  );
}

/** Tudo o que há investido hoje e onde está: a reserva e cada ativo, com o tamanho do que vale. */
export const InvestmentsHero = memo(function InvestmentsHero(props: InvestmentsHeroProps) {
  const { month, currentMonth, assets, reserve, reserveProjection, inflation, contributions, className } = props;
  const { onOpenAsset, onOpenReserve, onAdd } = props;
  const total = round2(assets.value + reserve.total);
  const legend = [
    ...(reserve.total > 0 ? [{ id: "reserve", label: "Reserva", color: "bg-asset-reserve", value: reserve.total }] : []),
    ...[...assets.groups]
      .sort((a, b) => b.value - a.value)
      .map(({ assetClass, value }) => ({
        id: assetClass,
        label: CLASS_INFO[assetClass].label,
        color: CLASS_INFO[assetClass].color,
        value,
      })),
  ].filter((item) => item.value > 0);

  return (
    <Card id="resumo" className={cn("flex flex-col gap-[26px]", className)}>
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
        <div className="flex flex-col gap-2.5">
          <span className="flex items-center gap-2.5 text-[15px] font-medium text-muted">
            <Wallet className="h-5 w-5 flex-none" strokeWidth={2} aria-hidden />
            Patrimônio hoje
          </span>
          <p className="display text-[clamp(45px,5.3vw,72px)] leading-[0.9] tracking-[-0.055em] text-ink">
            <BigMoney value={total} />
          </p>
        </div>
        {total > 0 && (
          <div className="flex gap-8">
            <ShareFigure label="Na reserva" share={reserve.total / total} />
            <ShareFigure label="Em ativos" share={assets.value / total} />
          </div>
        )}
      </div>

      {total > 0 ? (
        <>
          <WealthTreemap
            assets={assets}
            reserve={reserve}
            projection={reserveProjection}
            inflation={inflation}
            onOpenAsset={onOpenAsset}
            onOpenReserve={onOpenReserve}
          />
          <ul className="flex flex-wrap items-center gap-x-[22px] gap-y-2 text-[14px] text-muted">
            {legend.map((item) => (
              <li key={item.id} className="flex items-center gap-2">
                <span aria-hidden className={cn("h-2.5 w-2.5 flex-none rounded-[3px]", item.color)} />
                <span>
                  {item.label} <strong className="font-semibold text-ink">{formatShareExact(item.value / total)}</strong>
                </span>
              </li>
            ))}
            <li className="hidden sm:block">O tamanho de cada bloco é o valor.</li>
          </ul>
          <p className="money text-[13px] text-muted">
            {assets.groups.length > 0 && describeContribution(month, month < currentMonth, contributions)}
            {assets.atCost > 0 &&
              ` ${assets.atCost === 1 ? "1 ativo sem preço atual conta" : `${assets.atCost} ativos sem preço atual contam`} pelo preço médio.`}
          </p>
        </>
      ) : (
        <div className="flex flex-1 flex-col items-start justify-center gap-4 rounded-[20px] border border-dashed border-ink/20 px-5 py-8">
          <p className="max-w-[36em] text-[14px] text-muted">
            Anote o que você tem guardado e os ativos que comprou para ver tudo num lugar só.
          </p>
          <Button onClick={onAdd}>
            <Plus className="h-[18px] w-[18px]" aria-hidden /> Adicionar um ativo
          </Button>
        </div>
      )}
    </Card>
  );
});
