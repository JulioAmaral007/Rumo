"use client";

import { memo } from "react";
import { Target } from "lucide-react";

import { BigMoney } from "@/components/ui/big-money";
import { Card } from "@/components/ui/card";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import { RESERVE_FLOOR_MONTHS } from "@/services/overview.service";
import type { ContributionPlan, ContributionReason, ContributionStep } from "@/types/portfolio-analysis";

import { formatShareExact } from "./asset-format";
import { PanelHeader } from "./panel-header";

/** Por que o dinheiro vai para ali, numa frase. */
function describeReason(reason: ContributionReason): string {
  switch (reason.type) {
    case "reserve":
      return `Faltam ${formatCurrencyBRL(reason.missing)} para ${RESERVE_FLOOR_MONTHS} meses de gastos fixos.`;
    case "international":
      return `${formatShareExact(reason.share)} do patrimônio, abaixo do mínimo de ${formatShareExact(reason.limit)}.`;
    case "room":
      return `${formatShareExact(reason.share)} do patrimônio, teto de ${formatShareExact(reason.limit)}: ainda cabe.`;
    case "no-cap":
      return "Não tem teto: não mexe nos outros limites.";
  }
}

function describeTarget({ label, ticker, spreadOver, reason }: ContributionStep): string {
  if (reason.type !== "room") return label;
  const target = ticker ? `${label} · por exemplo ${ticker}` : `${label} · um ativo novo`;
  return spreadOver > 1 ? `${target}, em pelo menos ${spreadOver} ativos` : target;
}

/**
 * Onde pôr o aporte médio do mês para a carteira ficar dentro dos limites: primeiro a reserva e o mínimo de
 * internacionais, depois onde ainda há folga. Corrigir aportando, em vez de vender, não gera imposto.
 */
export const NextContributionCard = memo(function NextContributionCard({
  plan,
  className,
}: {
  plan: ContributionPlan;
  className?: string;
}) {
  const { amount, isReference, steps, breaches } = plan;

  return (
    <Card id="aporte" className={cn("flex flex-col gap-[18px] sm:p-7", className)}>
      <PanelHeader title="Próximo aporte" icon={Target} aside={isReference ? "valor de exemplo" : "seu aporte médio"} />

      <div className="flex flex-col gap-1.5">
        <p className="display text-[clamp(32px,3vw,36px)] leading-none tracking-[-0.035em] text-ink">
          <BigMoney value={amount} />
        </p>
        <p className="text-[13px] text-muted">
          {isReference
            ? "Você ainda não tem aportes registrados: a conta usa este valor de exemplo."
            : "Dividido assim, ele cabe nos seus limites:"}
        </p>
      </div>

      <ol className="flex flex-col gap-3">
        {steps.map((step) => (
          <li key={step.id} className="flex flex-col gap-0.5 rounded-2xl bg-sunken px-4 py-3">
            <div className="flex items-baseline justify-between gap-3">
              <span className="min-w-0 text-[14px] font-semibold leading-tight text-ink">{describeTarget(step)}</span>
              <span className="money flex-none text-[15px] font-semibold text-ink">{formatCurrencyBRL(step.amount)}</span>
            </div>
            <p className="text-[12px] text-muted">{describeReason(step.reason)}</p>
          </li>
        ))}
      </ol>

      {breaches.length > 0 && (
        <div className="flex flex-col gap-1.5 border-t border-line pt-3.5 text-[13px] text-muted">
          <p>Só aportando, para voltar ao limite:</p>
          <ul className="flex flex-col gap-1">
            {breaches.map((breach) => (
              <li key={breach.label} className="flex justify-between gap-3">
                <span>{breach.label}</span>
                <span className="money text-right text-ink">
                  {formatCurrencyBRL(breach.contribute)} · {breach.months} {breach.months === 1 ? "aporte" : "aportes"}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className="mt-auto text-[12px] leading-relaxed text-muted">
        Regra prática sobre os seus limites e a reserva de {RESERVE_FLOOR_MONTHS} meses, não recomendação: não olha preço
        nem a qualidade do ativo. Aportar corrige o desvio sem vender, então não gera imposto.
      </p>
    </Card>
  );
});
