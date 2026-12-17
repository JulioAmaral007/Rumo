"use client";

import { memo, useMemo } from "react";
import { Check, ShieldAlert, TriangleAlert } from "lucide-react";

import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { STALE_PRICE_DAYS } from "@/services/asset.service";
import { getContributionPlan } from "@/services/contribution-plan.service";
import type { SuggestionGroup } from "@/services/suggestion.service";
import type { AllocationCheck, AssetSummary, OutdatedPrices } from "@/types/asset";
import type { MonthKey } from "@/types/month";
import type { ReserveCheck } from "@/types/overview";

import { formatShareExact } from "./asset-format";
import { getInsideChips, getRulerRows, InsideLimits, LimitsRuler } from "./limits-ruler";
import { NextContribution } from "./limits-plan";
import { PanelHeader } from "./panel-header";
import { StudyCombos } from "./study-combos";

const listFormat = new Intl.ListFormat("pt-BR", { type: "conjunction" });

/** Os limites são tão bons quanto os preços: o que não está atualizado é dito, com o nome. */
function PriceNotice({
  outdated,
  isLoading,
}: {
  outdated: OutdatedPrices;
  isLoading: boolean;
}) {
  const { atCost, stale } = outdated;
  const warnings = isLoading
    ? [
        "Buscando as cotações: por enquanto, as fatias usam o preço digitado ou o preço médio.",
      ]
    : [
        atCost.length > 0
          ? `Sem preço atual, contados pelo preço médio: ${listFormat.format(atCost)}.`
          : null,
        stale.length > 0
          ? `Preço digitado há mais de ${STALE_PRICE_DAYS} dias: ${listFormat.format(stale)}.`
          : null,
      ].filter((warning): warning is string => warning !== null);
  if (warnings.length === 0) return null;

  return (
    <div
      role="note"
      className="flex items-start gap-2 rounded-2xl bg-sunken px-4 py-3 text-[13px] text-muted"
    >
      <TriangleAlert
        className="mt-0.5 h-3.5 w-3.5 flex-none text-bad"
        aria-hidden
      />
      <div className="flex min-w-0 flex-col gap-1">
        {warnings.map((warning) => (
          <p key={warning}>{warning}</p>
        ))}
      </div>
    </div>
  );
}

interface LimitsCardProps {
  /** Já calculados pela página, sobre o patrimônio de hoje (ativos mais o guardado a CDI). */
  checks: AllocationCheck[];
  /** O piso da reserva em meses de gasto fixo; `null` sem gastos fixos. */
  reserveCheck: ReserveCheck | null;
  outdated: OutdatedPrices;
  /** A fatia de investir da sobra do mês do calendário; `null` sem salário conhecido. */
  investBudget: number | null;
  month: MonthKey;
  /** A pesquisa de sugestões mais recente; `null` sem nenhuma. */
  study: { groups: SuggestionGroup[]; researchedAt: string } | null;
  summary: AssetSummary;
  savings: number;
  /** Primeira busca das cotações em andamento: o veredito ainda pode mudar. */
  isLoadingQuotes: boolean;
  className?: string;
}

/**
 * Os limites pessoais da carteira (piso da reserva, teto de ações e de FIIs, piso de internacionais, teto por ativo e
 * de cripto), cada um com onde a carteira está hoje.
 */
export const LimitsCard = memo(function LimitsCard({
  checks,
  reserveCheck,
  outdated,
  investBudget,
  month,
  study,
  summary,
  savings,
  isLoadingQuotes,
  className,
}: LimitsCardProps) {
  const outside =
    checks.filter((check) => !check.isOk).length +
    (reserveCheck && !reserveCheck.isOk ? 1 : 0);
  const plan = useMemo(
    () => getContributionPlan(checks, reserveCheck, investBudget),
    [checks, reserveCheck, investBudget],
  );
  const rows = useMemo(() => getRulerRows(checks, reserveCheck), [checks, reserveCheck]);
  const chips = useMemo(() => getInsideChips(checks, reserveCheck), [checks, reserveCheck]);
  // O ouro fica fora do piso dos internacionais e é dito, com a fatia, para não parecer esquecido.
  const excluded = useMemo(() => {
    const gold = checks.flatMap((check) => check.excluded);
    return gold.length > 0
      ? `Ouro fora da conta: ${listFormat.format(gold.map((item) => `${item.ticker}, ${formatShareExact(item.share)}`))}`
      : null;
  }, [checks]);

  return (
    <Card
      id="limites"
      className={cn("@container flex flex-col sm:p-7", className)}
    >
      <PanelHeader title="Limites" icon={ShieldAlert}>
        {isLoadingQuotes ? (
          <span className="rounded-full bg-sunken px-3 py-1.5 text-[13px] font-semibold text-muted">
            Conferindo preços
          </span>
        ) : (
          <span
            className={cn(
              "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold",
              outside > 0 ? "bg-bad/10 text-bad" : "bg-lime-soft text-good",
            )}
          >
            {outside > 0 ? (
              <TriangleAlert className="h-3.5 w-3.5" aria-hidden />
            ) : (
              <Check className="h-3.5 w-3.5" strokeWidth={2.4} aria-hidden />
            )}
            {outside === 0
              ? "Todos dentro"
              : outside === 1
                ? "1 fora do limite"
                : `${outside} fora do limite`}
          </span>
        )}
      </PanelHeader>

      <div className="flex flex-1 flex-col gap-[22px] pt-[22px]">
        <PriceNotice outdated={outdated} isLoading={isLoadingQuotes} />

        {plan && <NextContribution plan={plan} month={month} />}
        {study && investBudget !== null && investBudget > 0 && (
          <StudyCombos
            groups={study.groups}
            researchedAt={study.researchedAt}
            budget={investBudget}
            summary={summary}
            savings={savings}
          />
        )}
        <LimitsRuler rows={rows} />
        <div className="mt-auto">
          <InsideLimits chips={chips} excluded={excluded} />
        </div>
      </div>
    </Card>
  );
});
