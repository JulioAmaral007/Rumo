"use client";

import { memo } from "react";
import { Check, ShieldAlert, TriangleAlert } from "lucide-react";

import { Card } from "@/components/ui/card";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import { ALLOCATION_LIMITS, STALE_PRICE_DAYS } from "@/services/asset.service";
import type { AllocationCheck, AllocationFix, OutdatedPrices } from "@/types/asset";
import type { ReserveCheck } from "@/types/overview";

import { formatLimitShare, formatShareExact } from "./asset-format";
import { PanelHeader } from "./panel-header";

/** A escala comum das barras vai pelo menos até aqui (0,4 = 40% do patrimônio), para os limites ficarem comparáveis. */
const MIN_DOMAIN = 0.4;

const listFormat = new Intl.ListFormat("pt-BR", { type: "conjunction" });

/** O que a linha diz do estado fora do limite, em palavras: a cor só reforça. */
function describeStatus({ kind }: AllocationCheck): string {
  return kind === "max" ? "Acima do limite" : "Abaixo do mínimo";
}

/**
 * O que falta, em reais, só aportando: os limites não são motivo para vender (pedido do dono, 2026-12-10). Num teto,
 * para de comprar e o aporte em outro lugar dilui; os destinos citados são os que não têm teto, para um ajuste não
 * estourar outro limite. No piso, é meta de aporte.
 */
function describeFix({ kind, offenders }: AllocationCheck, fix: AllocationFix): string {
  const { contribute, reserveBreaksFloor } = fix;
  if (kind === "min") {
    return `Meta de aporte, sem vender nada: comprar ${formatCurrencyBRL(contribute)} aqui.`;
  }
  const paused = offenders.length > 0 ? listFormat.format(offenders.map((item) => item.ticker)) : "esta classe";
  if (!reserveBreaksFloor) {
    return `Sem vender: pare de comprar ${paused} e aporte ${formatCurrencyBRL(contribute)} na reserva, no Tesouro ou em internacionais.`;
  }
  const floor = formatShareExact(ALLOCATION_LIMITS.international);
  return `Sem vender: pare de comprar ${paused} e aporte ${formatCurrencyBRL(contribute)} em internacionais. Na reserva ou no Tesouro, esse aporte deixaria os internacionais abaixo de ${floor}.`;
}

function LimitRow({ check, domain }: { check: AllocationCheck; domain: number }) {
  const { label, kind, limit, share, isOk, offenders, excluded, fix } = check;

  return (
    <li className="flex flex-col gap-2">
      <div className="flex items-baseline gap-2">
        <span className="min-w-0 flex-1 text-[14px] font-medium leading-tight text-ink">{label}</span>
        <span className="money flex-none text-[14px] font-semibold text-ink">{formatLimitShare(share, kind, isOk)}</span>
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
              {offenders.length > 0 &&
                `: ${offenders.map((item) => `${item.ticker} ${formatLimitShare(item.share, "max", false)}`).join(", ")}`}
            </span>
          </p>
          {fix && <p className="pl-5 text-muted">{describeFix(check, fix)}</p>}
        </div>
      )}

      {excluded.length > 0 && (
        <p className="text-[12px] text-muted">
          Ouro fora da conta: {listFormat.format(excluded.map((item) => `${item.ticker}, ${formatShareExact(item.share)}`))} do
          patrimônio.
        </p>
      )}
    </li>
  );
}

const monthsFormat = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });

/** O piso da reserva, em meses de gastos fixos mais parcelas: a escala é a dela, não a do patrimônio. */
function ReserveRow({ check }: { check: ReserveCheck }) {
  const { floorMonths, months, isOk, missing, monthly, withInstallments } = check;
  const domain = Math.max(floorMonths * 1.25, months * 1.05);

  return (
    <li className="flex flex-col gap-2">
      <div className="flex items-baseline gap-2">
        <span className="min-w-0 flex-1 text-[14px] font-medium leading-tight text-ink">Reserva de emergência</span>
        <span className="money flex-none text-[14px] font-semibold text-ink">{monthsFormat.format(months)} meses</span>
        <span className="money w-[4.5rem] flex-none text-right text-[12px] text-muted">mín. {floorMonths} meses</span>
      </div>

      <div className="relative h-2 rounded-full bg-sunken" aria-hidden>
        <span
          className={cn("absolute inset-y-0 left-0 rounded-full motion-size", isOk ? "bg-slice-1" : "bg-bad")}
          style={{ width: `${Math.min(months / domain, 1) * 100}%` }}
        />
        <span
          className="absolute -top-1 -bottom-1 w-0.5 rounded-[1px] bg-ink"
          style={{ left: `calc(${(floorMonths / domain) * 100}% - 1px)` }}
        />
      </div>

      {!isOk && (
        <div className="flex flex-col gap-1 text-[13px]">
          <p className="flex items-start gap-1.5 text-bad">
            <TriangleAlert className="mt-0.5 h-3.5 w-3.5 flex-none" aria-hidden />
            <span>Abaixo do mínimo</span>
          </p>
          <p className="pl-5 text-muted">
            Faltam {formatCurrencyBRL(missing)} guardados a CDI para {floorMonths} meses dos seus gastos fixos
            {withInstallments ? " mais as parcelas" : ""} ({formatCurrencyBRL(monthly)} por mês). Quem ganha por hora
            costuma precisar de 6 a 12.
          </p>
        </div>
      )}
    </li>
  );
}

/** Os limites são tão bons quanto os preços: o que não está atualizado é dito, com o nome. */
function PriceNotice({ outdated, isLoading }: { outdated: OutdatedPrices; isLoading: boolean }) {
  const { atCost, stale } = outdated;
  const warnings = isLoading
    ? ["Buscando as cotações: por enquanto, as fatias usam o preço digitado ou o preço médio."]
    : [
        atCost.length > 0 ? `Sem preço atual, contados pelo preço médio: ${listFormat.format(atCost)}.` : null,
        stale.length > 0 ? `Preço digitado há mais de ${STALE_PRICE_DAYS} dias: ${listFormat.format(stale)}.` : null,
      ].filter((warning): warning is string => warning !== null);
  if (warnings.length === 0) return null;

  return (
    <div role="note" className="flex items-start gap-2 rounded-2xl bg-sunken px-4 py-3 text-[13px] text-muted">
      <TriangleAlert className="mt-0.5 h-3.5 w-3.5 flex-none text-bad" aria-hidden />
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
  /** Primeira busca das cotações em andamento: o veredito ainda pode mudar. */
  isLoadingQuotes: boolean;
  className?: string;
}

/**
 * Os limites pessoais da carteira (piso da reserva, teto de ações e de FIIs, piso de internacionais, teto por ativo e
 * de cripto), cada um com onde a carteira está hoje.
 */
export const LimitsCard = memo(function LimitsCard({ checks, reserveCheck, outdated, isLoadingQuotes, className }: LimitsCardProps) {
  const outside = checks.filter((check) => !check.isOk).length + (reserveCheck && !reserveCheck.isOk ? 1 : 0);
  // A folga de 5% depois da maior barra não pode levar a escala além do patrimônio todo.
  const domain = Math.min(1, Math.max(MIN_DOMAIN, ...checks.map((check) => Math.max(check.share, check.limit) * 1.05)));

  return (
    <Card id="limites" className={cn("flex flex-col gap-[18px] sm:p-7", className)}>
      <PanelHeader title="Limites da carteira" icon={ShieldAlert}>
        {isLoadingQuotes ? (
          <span className="rounded-full bg-sunken px-3 py-1.5 text-[13px] font-semibold text-muted">Conferindo preços</span>
        ) : (
          <span
            className={cn(
              "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold",
              outside > 0 ? "bg-bad/10 text-bad" : "bg-lime-soft text-good"
            )}
          >
            {outside > 0 ? <TriangleAlert className="h-3.5 w-3.5" aria-hidden /> : <Check className="h-3.5 w-3.5" strokeWidth={2.4} aria-hidden />}
            {outside === 0 ? "Todos dentro" : outside === 1 ? "1 fora do limite" : `${outside} fora do limite`}
          </span>
        )}
      </PanelHeader>

      <PriceNotice outdated={outdated} isLoading={isLoadingQuotes} />

      {/* Esticado até a altura dos vizinhos, o espaço que sobra se reparte entre os limites. */}
      <ul className="flex flex-1 flex-col justify-between gap-4">
        {reserveCheck && <ReserveRow check={reserveCheck} />}
        {checks.map((check) => (
          <LimitRow key={check.id} check={check} domain={domain} />
        ))}
      </ul>

      <p className="text-[12px] leading-relaxed text-muted">
        Barras na mesma escala, de 0 a {formatShareExact(domain)} do patrimônio; a reserva tem a sua, em meses. O traço
        escuro marca o limite.
      </p>
    </Card>
  );
});
