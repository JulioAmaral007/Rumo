"use client";

import { BigMoney } from "@/components/ui/big-money";
import { Card } from "@/components/ui/card";
import { monthName } from "@/lib/month";
import { cn, formatCurrencyBRL, round2 } from "@/lib/utils";
import type { AssetSummary } from "@/types/asset";
import type { WorkEquivalent } from "@/types/investment";
import type { MonthKey } from "@/types/month";

import { HERO_GLOW } from "../_dashboard/hero-glow";
import { WealthRuler } from "./wealth-ruler";

interface InvestmentsHeroProps {
  month: MonthKey;
  /** O mês do calendário, o padrão do app. */
  currentMonth: MonthKey;
  assets: AssetSummary;
  /** O dinheiro guardado a CDI, estimado no mês do calendário. */
  savings: number;
  /** O que o dinheiro rende no mês escolhido. */
  passive: WorkEquivalent;
  /** Ainda não há nada guardado nem ativo cadastrado. */
  isFirstUse: boolean;
  className?: string;
}

function Money({ value }: { value: number }) {
  return <strong className="money whitespace-nowrap font-semibold text-ink">{formatCurrencyBRL(value)}</strong>;
}

/** A frase que resume o mês: quanto o dinheiro rende nele e de onde vem. */
function Headline({ month, isPast, passive }: { month: MonthKey; isPast: boolean; passive: WorkEquivalent }) {
  const { amount, netYield, dividends } = passive;
  const name = monthName(month);

  if (amount === 0) return <>Nenhum rendimento ou provento em {name}.</>;

  const verb = isPast ? "rendeu" : "deve render";
  if (dividends.amount === 0) {
    return (
      <>
        Em {name}, o que você guardou {verb} cerca de <Money value={netYield.amount} />, já sem o imposto de renda.
      </>
    );
  }
  if (netYield.amount === 0) {
    return (
      <>
        Em {name}, seus ativos somam <Money value={dividends.amount} /> em proventos.
      </>
    );
  }
  return (
    <>
      Em {name}, seu dinheiro {verb} cerca de <Money value={amount} />: <Money value={netYield.amount} /> da reserva, já
      sem IR, e <Money value={dividends.amount} /> em proventos.
    </>
  );
}

/** Tudo o que há investido hoje, o que isso rende no mês escolhido e onde está o dinheiro. */
export function InvestmentsHero({ month, currentMonth, assets, savings, passive, isFirstUse, className }: InvestmentsHeroProps) {
  const total = round2(assets.value + savings);

  return (
    <Card id="resumo" className={cn("relative flex flex-col gap-7 overflow-hidden sm:p-8", className)} style={HERO_GLOW}>
      <div>
        <p className="eyebrow">Patrimônio hoje</p>
        <p className="display mt-3 text-[clamp(44px,7vw,76px)] leading-none tracking-[-0.045em] text-ink">
          <BigMoney value={total} />
        </p>
        <p className="mt-4 max-w-[34em] text-[clamp(15px,1.5vw,18px)] leading-normal text-muted">
          {isFirstUse ? (
            <>Anote o que você tem guardado e os ativos que comprou para ver tudo num lugar só.</>
          ) : (
            <Headline month={month} isPast={month < currentMonth} passive={passive} />
          )}
        </p>
        {assets.atCost > 0 && (
          <p className="mt-2 max-w-md text-[12px] text-faint">
            {assets.atCost === 1 ? "1 ativo sem preço atual conta" : `${assets.atCost} ativos sem preço atual contam`}{" "}
            pelo preço médio.
          </p>
        )}
      </div>

      {total > 0 && <WealthRuler assets={assets} savings={savings} />}
    </Card>
  );
}
