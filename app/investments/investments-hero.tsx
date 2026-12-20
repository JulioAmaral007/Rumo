"use client";

import { BigMoney } from "@/components/ui/big-money";
import { Card } from "@/components/ui/card";
import { monthName } from "@/lib/month";
import { cn, formatCurrencyBRL, round2 } from "@/lib/utils";
import type { AssetSummary, ContributionSummary } from "@/types/asset";
import type { MonthKey } from "@/types/month";

import { WealthRuler } from "./wealth-ruler";

interface InvestmentsHeroProps {
  month: MonthKey;
  /** O mês do calendário, o padrão do app. */
  currentMonth: MonthKey;
  assets: AssetSummary;
  /** O dinheiro guardado a CDI, estimado no mês do calendário. */
  savings: number;
  /** As compras e vendas de ativos nos 12 meses até o mês escolhido (o último é ele). */
  contributions: ContributionSummary;
  /** Há algum ativo cadastrado; sem nenhum, o dinheiro está todo na reserva. */
  hasAssets: boolean;
  /** Ainda não há nada guardado nem ativo cadastrado. */
  isFirstUse: boolean;
  className?: string;
}

function Money({ value }: { value: number }) {
  return <strong className="money whitespace-nowrap font-semibold text-ink">{formatCurrencyBRL(value)}</strong>;
}

/** A partir de quantos meses seguidos com compra a frase menciona a sequência. */
const STREAK_TO_MENTION = 3;

/** "A média é R$ X por mês nos últimos N meses": o ritmo de aporte, para comparar o mês com ele. */
function Average({ contributions }: { contributions: ContributionSummary }) {
  const { average, activeMonths } = contributions;
  if (activeMonths < 2 || average <= 0) return null;
  return (
    <>
      {" "}
      A média é de <Money value={average} /> por mês nos últimos {activeMonths} meses.
    </>
  );
}

/**
 * A frase do mês: quanto foi aportado em ativos. O que o dinheiro rende no mês fica no card escuro ao lado ("Seu
 * dinheiro trabalhando"), que já o mostra em reais e em horas; repetir aqui deixava os dois cards iguais.
 */
function Headline({ month, isPast, contributions }: { month: MonthKey; isPast: boolean; contributions: ContributionSummary }) {
  const name = monthName(month);
  const ofMonth = contributions.history[contributions.history.length - 1];
  const bought = ofMonth?.bought ?? 0;
  const sold = ofMonth?.sold ?? 0;

  if (bought > 0) {
    return (
      <>
        Em {name} você aportou <Money value={bought} /> em ativos
        {sold > 0 && (
          <>
            {" "}
            e vendeu <Money value={sold} />
          </>
        )}
        .{contributions.streak >= STREAK_TO_MENTION && ` São ${contributions.streak} meses seguidos com aporte.`}
        <Average contributions={contributions} />
      </>
    );
  }

  return (
    <>
      {sold > 0 ? (
        <>
          Em {name} você vendeu <Money value={sold} /> e não comprou ativos.
        </>
      ) : (
        <>Nenhuma compra de ativo em {name}{isPast ? "" : " até agora"}.</>
      )}
      <Average contributions={contributions} />
    </>
  );
}

/** Tudo o que há investido hoje, o que foi aportado no mês escolhido e onde está o dinheiro. */
export function InvestmentsHero(props: InvestmentsHeroProps) {
  const { month, currentMonth, assets, savings, contributions, hasAssets, isFirstUse, className } = props;
  const total = round2(assets.value + savings);

  return (
    <Card id="resumo" className={cn("relative flex flex-col gap-7 overflow-hidden hero-surface sm:p-8", className)}>
      <div>
        <p className="eyebrow">Patrimônio hoje</p>
        <p className="display mt-3 text-[clamp(44px,7vw,76px)] leading-none tracking-[-0.045em] text-ink">
          <BigMoney value={total} />
        </p>
        <p className="mt-4 max-w-[34em] text-[clamp(15px,1.5vw,18px)] leading-normal text-muted">
          {isFirstUse ? (
            <>Anote o que você tem guardado e os ativos que comprou para ver tudo num lugar só.</>
          ) : !hasAssets ? (
            <>Por enquanto, tudo está na reserva. Quando você comprar um ativo, o aporte de cada mês aparece aqui.</>
          ) : (
            <Headline month={month} isPast={month < currentMonth} contributions={contributions} />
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
