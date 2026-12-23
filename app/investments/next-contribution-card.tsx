"use client";

import { memo, useMemo } from "react";
import { ArrowRight, Check, PiggyBank } from "lucide-react";

import { Card } from "@/components/ui/card";
import { monthName } from "@/lib/month";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import { getContributionEffects, getContributionPlan, type ContributionEffect } from "@/services/contribution-plan.service";
import type { SuggestionGroup } from "@/services/suggestion.service";
import type { AllocationCheck, AssetSummary } from "@/types/asset";
import type { MonthKey } from "@/types/month";
import type { ReserveCheck } from "@/types/overview";

import { formatLimitShare, formatShareExact, spellCount } from "./asset-format";
import { formatDuration } from "./freedom-ladder";
import { StudyCombos } from "./study-combos";

const DESTINATION_TEXT = {
  international: "em investimentos internacionais",
  free: "na reserva, no Tesouro ou em internacionais",
} as const;

function EffectRow({ effect }: { effect: ContributionEffect }) {
  const { name, kind, before, after, isResolved } = effect;
  const Icon = isResolved ? Check : ArrowRight;
  const value = isResolved ? formatShareExact(after) : formatLimitShare(after, kind, false);
  const verb = after > before ? "sobe" : "cai";
  return (
    <li className="flex min-h-11 items-center gap-3 border-t-[1.5px] border-ink/20">
      <Icon className="h-[18px] w-[18px] flex-none" strokeWidth={2.6} aria-hidden />
      <span className="min-w-0 flex-1 text-[15px] font-semibold">{name}</span>
      <span className="money text-right text-[14px]">
        {kind === "min" ? `sobe de ${formatShareExact(before)} para ${value}` : `${verb} para ${value}`}
        {!isResolved && <span className="sr-only">, ainda fora do limite</span>}
      </span>
    </li>
  );
}

/** O que o aporte faz com os limites, numa frase. */
function describeEffects(effects: ContributionEffect[], alerts: number): string {
  const resolved = effects.filter((effect) => effect.isResolved).length;
  if (resolved === 0) return "Ainda não põe nenhum limite no lugar, mas anda na direção, sem vender nada:";
  if (resolved === alerts) {
    return resolved === 1 ? "Coloca o limite no lugar sem vender nada:" : `Coloca os ${spellCount(resolved)} limites no lugar sem vender nada:`;
  }
  return `Coloca ${spellCount(resolved)} dos ${spellCount(alerts)} limites no lugar sem vender nada:`;
}

interface NextContributionCardProps {
  checks: AllocationCheck[];
  reserveCheck: ReserveCheck | null;
  /** A fatia de investir da sobra do mês do calendário; `null` sem salário conhecido. */
  budget: number | null;
  month: MonthKey;
  /** O patrimônio de hoje: ativos mais o guardado. */
  netWorth: number;
  /** A média de compras de ativos por mês nos últimos 12 meses. */
  averageContribution: number;
  /** A pesquisa de sugestões mais recente; `null` sem nenhuma. */
  study: { groups: SuggestionGroup[]; researchedAt: string } | null;
  summary: AssetSummary;
  savings: number;
  onAdd: () => void;
  className?: string;
}

/** "Próximo aporte": o que o mês separa para investir, onde colocar e o que isso muda nos limites, sem vender nada. */
export const NextContributionCard = memo(function NextContributionCard(props: NextContributionCardProps) {
  const { checks, reserveCheck, budget, month, netWorth, averageContribution, study, summary, savings } = props;
  const { onAdd, className } = props;
  const plan = useMemo(() => getContributionPlan(checks, reserveCheck, budget), [checks, reserveCheck, budget]);
  const effects = useMemo(() => (plan ? getContributionEffects(checks, plan, netWorth) : []), [checks, plan, netWorth]);
  const reserve = reserveCheck && !reserveCheck.isOk ? reserveCheck : null;
  const hasBudget = budget !== null && budget > 0;
  const amount = plan?.amount ?? (hasBudget ? budget : null);

  const notes = [
    reserve
      ? `A reserva fica à parte: faltam ${formatCurrencyBRL(reserve.missing)} para ${reserve.floorMonths} meses.`
      : null,
    plan?.months ? `Os limites pedem ${formatCurrencyBRL(plan.needed)}: cerca de ${formatDuration(plan.months)} neste ritmo.` : null,
    hasBudget ? `É o que a sobra de ${monthName(month)} separa para investir.` : null,
    budget === 0 && plan ? `A sobra de ${monthName(month)} não separa nada para investir: este é o valor que os limites pedem.` : null,
    averageContribution > 0 ? `Sua média é de ${formatCurrencyBRL(averageContribution)} por mês em ativos.` : null,
  ].filter((note): note is string => note !== null);

  return (
    <Card id="proximo-aporte" className={cn("lime-scope @container flex flex-col gap-5 bg-lime text-ink", className)}>
      <div className="flex flex-col gap-2.5">
        <h2 className="flex items-center gap-2.5 text-[15px] font-medium">
          <PiggyBank className="h-5 w-5 flex-none" strokeWidth={2} aria-hidden />
          Próximo aporte
        </h2>
        {amount !== null ? (
          <>
            <p className="money text-[clamp(33px,3.2vw,42px)] leading-[0.95] font-bold tracking-[-0.05em]">
              {formatCurrencyBRL(amount)}
            </p>
            <p className="text-[clamp(17px,1.6vw,22px)] leading-[1.1] font-bold tracking-[-0.03em] text-balance">
              {plan ? DESTINATION_TEXT[plan.destination] : "para investir este mês"}
            </p>
          </>
        ) : (
          <p className="text-[clamp(22px,2.4vw,28px)] leading-[1.1] font-bold tracking-[-0.03em] text-balance">
            Nenhum limite pede aporte agora
          </p>
        )}
      </div>

      {plan && effects.length > 0 ? (
        <>
          <p className="text-[15px]">{describeEffects(effects, plan.alerts)}</p>
          <ul className="-mt-2.5">
            {effects.map((effect) => (
              <EffectRow key={effect.id} effect={effect} />
            ))}
          </ul>
        </>
      ) : (
        <p className="text-[15px]">
          {amount !== null
            ? "Os limites de fatia estão no lugar: dá para escolher o destino sem passar deles."
            : budget === 0
              ? `A sobra de ${monthName(month)} não separa nada para investir.`
              : "Os limites de fatia estão no lugar."}
        </p>
      )}

      <button
        type="button"
        onClick={onAdd}
        className="min-h-[60px] cursor-pointer rounded-[20px] bg-ink px-[22px] text-[15px] font-bold text-on-ink transition-opacity hover:opacity-90"
      >
        Anotar aporte
      </button>

      {study && hasBudget && (
        <StudyCombos
          groups={study.groups}
          researchedAt={study.researchedAt}
          budget={budget}
          summary={summary}
          savings={savings}
        />
      )}

      {notes.length > 0 && <p className="money mt-auto border-t-[1.5px] border-ink/20 pt-5 text-[14px]">{notes.join(" ")}</p>}
    </Card>
  );
});
