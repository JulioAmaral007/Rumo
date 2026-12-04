"use client";

import { useState } from "react";
import { ArrowDownRight, ArrowUpRight, Loader2, Pencil } from "lucide-react";

import { BigMoney } from "@/components/ui/big-money";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Sheet } from "@/components/ui/sheet";
import { monthName } from "@/lib/month";
import { cn, formatCurrencyBRL, round2 } from "@/lib/utils";
import type { AssetSummary } from "@/types/asset";
import type { Portfolio, WorkEquivalent } from "@/types/investment";
import type { MonthKey } from "@/types/month";

import { HERO_GLOW } from "../_dashboard/hero-glow";
import { MonthSwitcher } from "../_dashboard/month-switcher";
import { formatChange, formatSigned } from "./asset-format";
import { WealthRuler } from "./wealth-ruler";
import { YieldSettingsForm } from "./yield-settings-form";

interface InvestmentsHeroProps {
  month: MonthKey;
  /** O mês do calendário, o padrão do app. */
  currentMonth: MonthKey;
  onMonthChange: (month: MonthKey) => void;
  assets: AssetSummary;
  /** O dinheiro guardado a CDI, estimado no mês do calendário. */
  savings: number;
  /** O que o dinheiro rende no mês escolhido. */
  passive: WorkEquivalent;
  rates: Pick<Portfolio, "cdiRate" | "cdiPercent">;
  /** Há dinheiro guardado: só então a taxa de rendimento importa. */
  hasSavings: boolean;
  /** Ainda não há nada guardado nem ativo cadastrado. */
  isFirstUse: boolean;
  isLoadingQuotes: boolean;
  className?: string;
}

const decimal = (value: number) => String(value).replace(".", ",");

function Money({ value }: { value: number }) {
  return <span className="money whitespace-nowrap text-ink">{formatCurrencyBRL(value)}</span>;
}

/** A frase que resume o mês: quanto o dinheiro rende nele e de onde vem. */
function Headline({ month, isPast, passive }: { month: MonthKey; isPast: boolean; passive: WorkEquivalent }) {
  const { amount, netYield, dividends } = passive;
  const name = monthName(month);

  if (amount === 0) return <>Nenhum rendimento ou provento em {name}.</>;

  const verb = isPast ? "rendeu" : "rende";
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
      Em {name}, seu dinheiro {verb} cerca de <Money value={amount} />: <Money value={netYield.amount} /> do guardado e{" "}
      <Money value={dividends.amount} /> de proventos.
    </>
  );
}

/** Tudo o que há investido hoje, o que isso rende no mês escolhido e como se divide. */
export function InvestmentsHero(props: InvestmentsHeroProps) {
  const { month, currentMonth, onMonthChange, assets, savings, passive, rates, className } = props;
  const [isEditingRates, setIsEditingRates] = useState(false);
  const total = round2(assets.value + savings);
  const isDown = assets.gain < 0;
  const Arrow = isDown ? ArrowDownRight : ArrowUpRight;

  const showsPills = month !== currentMonth || props.hasSavings;

  return (
    <Card id="resumo" className={cn("relative overflow-hidden sm:p-8 xl:p-[52px]", className)} style={HERO_GLOW}>
      <div className="flex flex-wrap items-end justify-between gap-x-14 gap-y-7">
        <div className="min-w-0 flex-[1_1_480px]">
          {/* Só o patrimônio e os ativos não seguem o mês do seletor. */}
          <p className="eyebrow flex flex-wrap gap-x-2.5">
            <span>Patrimônio e ativos são de hoje</span>
            <span>· o resto segue o mês</span>
          </p>

          <MonthSwitcher month={month} onMonthChange={onMonthChange} className="mt-4" />

          <p className="mt-5 max-w-[28em] text-[clamp(18px,2.4vw,27px)] font-medium leading-snug tracking-[-0.02em] text-muted">
            {props.isFirstUse ? (
              <>Anote o que você tem guardado e os ativos que comprou para ver tudo num lugar só.</>
            ) : (
              <Headline month={month} isPast={month < currentMonth} passive={passive} />
            )}
          </p>

          {showsPills && (
            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              {month !== currentMonth && <Button onClick={() => onMonthChange(currentMonth)}>Mês atual</Button>}
              {props.hasSavings && (
                <Button
                  variant="outline"
                  onClick={() => setIsEditingRates(true)}
                  aria-label="Mudar a taxa de rendimento do dinheiro guardado"
                  className="text-[13px] sm:text-[14px]"
                >
                  <Pencil className="h-4 w-4" /> {decimal(rates.cdiPercent)}% do CDI · CDI a {decimal(rates.cdiRate)}%
                </Button>
              )}
            </div>
          )}
        </div>

        <div className="min-w-0 flex-[0_1_auto]">
          <p className="eyebrow">Patrimônio hoje</p>
          <p className="display mt-1 text-[clamp(40px,5.6vw,68px)] leading-none tracking-[-0.045em] text-ink">
            <BigMoney value={total} />
          </p>
          {props.isLoadingQuotes ? (
            <p role="status" className="mt-2 flex items-center gap-2 text-[14px] text-muted">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Buscando cotações…
            </p>
          ) : assets.invested > 0 ? (
            <p
              className={cn(
                "mt-2 flex flex-wrap items-center gap-x-1.5 text-[14px] font-semibold",
                isDown ? "text-bad" : "text-good"
              )}
            >
              <Arrow className="h-4 w-4 flex-none" aria-hidden />
              <span className="money">
                {formatSigned(assets.gain)} ({formatChange(assets.gain / assets.invested)})
              </span>
              <span className="font-normal text-muted">nos ativos desde a compra</span>
            </p>
          ) : (
            <p className="mt-2 text-[14px] text-muted">
              {total > 0 ? "Só o dinheiro guardado, estimado hoje." : "Nada anotado ainda."}
            </p>
          )}
          {assets.atCost > 0 && !props.isLoadingQuotes && (
            <p className="mt-1 max-w-sm text-[12px] text-faint">
              {assets.atCost === 1 ? "1 ativo sem preço atual conta" : `${assets.atCost} ativos sem preço atual contam`}{" "}
              pelo preço médio.
            </p>
          )}
        </div>
      </div>

      {total > 0 && <WealthRuler assets={assets} savings={savings} />}

      {isEditingRates && (
        <Sheet title="Taxa de rendimento" onClose={() => setIsEditingRates(false)}>
          <YieldSettingsForm
            cdiRate={rates.cdiRate}
            cdiPercent={rates.cdiPercent}
            onDone={() => setIsEditingRates(false)}
          />
        </Sheet>
      )}
    </Card>
  );
}
