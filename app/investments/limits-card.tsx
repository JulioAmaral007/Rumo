"use client";

import { memo } from "react";
import { Check, ShieldAlert, TriangleAlert } from "lucide-react";

import { Card } from "@/components/ui/card";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import type { AllocationCheck, AllocationFix } from "@/types/asset";

import { formatShareExact } from "./asset-format";
import { PanelHeader } from "./panel-header";

/** A escala comum das barras vai pelo menos até aqui (0,4 = 40% do patrimônio), para os limites ficarem comparáveis. */
const MIN_DOMAIN = 0.4;

/** O que a linha diz do estado fora do limite, em palavras: a cor só reforça. */
function describeStatus({ kind }: AllocationCheck): string {
  return kind === "max" ? "Acima do limite" : "Abaixo do mínimo";
}

/**
 * O que falta, em reais, de dois jeitos: sem mexer no que se tem (mover) ou só aportando. Nos limites por ativo vale
 * para o maior deles, que vem nomeado.
 */
function describeFix({ kind, offenders }: AllocationCheck, { move, contribute }: AllocationFix): string {
  if (kind === "min") {
    return `Para chegar lá: comprar ${formatCurrencyBRL(contribute)} aqui, ou trazer ${formatCurrencyBRL(move)} de outros investimentos.`;
  }
  const subject = offenders[0] ? `${offenders[0].ticker}: ` : "";
  return `${subject}aportar ${formatCurrencyBRL(contribute)} em outros investimentos, ou tirar ${formatCurrencyBRL(move)} daqui.`;
}

function LimitRow({ check, domain }: { check: AllocationCheck; domain: number }) {
  const { label, kind, limit, share, isOk, offenders, fix } = check;

  return (
    <li className="flex flex-col gap-2">
      <div className="flex items-baseline gap-2">
        <span className="min-w-0 flex-1 text-[14px] font-medium leading-tight text-ink">{label}</span>
        <span className="money flex-none text-[14px] font-semibold text-ink">{formatShareExact(share)}</span>
        <span className="money w-[4.5rem] flex-none text-right text-[12px] text-muted">
          {kind === "max" ? "máx." : "mín."} {formatShareExact(limit)}
        </span>
      </div>

      <div className="relative h-2 rounded-full bg-sunken" aria-hidden>
        <span
          className={cn("absolute inset-y-0 left-0 rounded-full motion-size", isOk ? "bg-slice-1" : "bg-bad")}
          style={{ width: `${Math.min(share / domain, 1) * 100}%` }}
        />
        <span
          className="absolute -top-1 -bottom-1 w-0.5 rounded-[1px] bg-ink"
          style={{ left: `calc(${(limit / domain) * 100}% - 1px)` }}
        />
      </div>

      {!isOk && (
        <div className="flex flex-col gap-1 text-[13px]">
          <p className="flex items-start gap-1.5 text-bad">
            <TriangleAlert className="mt-0.5 h-3.5 w-3.5 flex-none" aria-hidden />
            <span>
              {describeStatus(check)}
              {offenders.length > 0 && `: ${offenders.map((item) => `${item.ticker} ${formatShareExact(item.share)}`).join(", ")}`}
            </span>
          </p>
          {fix && <p className="pl-5 text-muted">{describeFix(check, fix)}</p>}
        </div>
      )}
    </li>
  );
}

interface LimitsCardProps {
  /** Já calculados pela página, sobre o patrimônio de hoje (ativos mais o guardado a CDI). */
  checks: AllocationCheck[];
  className?: string;
}

/**
 * Os limites pessoais da carteira (teto de ações e de FIIs, piso de internacionais, teto por ativo e de cripto),
 * cada um com onde a carteira está hoje.
 */
export const LimitsCard = memo(function LimitsCard({ checks, className }: LimitsCardProps) {
  const outside = checks.filter((check) => !check.isOk).length;
  const domain = Math.max(MIN_DOMAIN, ...checks.map((check) => Math.max(check.share, check.limit) * 1.05));

  return (
    <Card id="limites" className={cn("flex flex-col gap-[18px] sm:p-7", className)}>
      <PanelHeader title="Limites da carteira" icon={ShieldAlert}>
        <span
          className={cn(
            "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold",
            outside > 0 ? "bg-bad/10 text-bad" : "bg-lime-soft text-good"
          )}
        >
          {outside > 0 ? <TriangleAlert className="h-3.5 w-3.5" aria-hidden /> : <Check className="h-3.5 w-3.5" strokeWidth={2.4} aria-hidden />}
          {outside === 0 ? "Todos dentro" : outside === 1 ? "1 fora do limite" : `${outside} fora do limite`}
        </span>
      </PanelHeader>

      {/* Esticado até a altura dos vizinhos, o espaço que sobra se reparte entre os limites. */}
      <ul className="flex flex-1 flex-col justify-between gap-4">
        {checks.map((check) => (
          <LimitRow key={check.id} check={check} domain={domain} />
        ))}
      </ul>

      <p className="text-[12px] leading-relaxed text-muted">
        Barras na mesma escala, de 0 a {formatShareExact(domain)} do patrimônio. O traço escuro marca o
        limite.
      </p>
    </Card>
  );
});
