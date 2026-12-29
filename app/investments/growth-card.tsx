"use client";

import { memo } from "react";
import { TrendingUp } from "lucide-react";

import { Card } from "@/components/ui/card";
import { CardTitle } from "@/components/ui/card-title";
import { monthLabel, monthName } from "@/lib/month";
import { capitalize, cn, formatCurrencyBRL, round2 } from "@/lib/utils";
import type { WealthGrowth, WealthPoint } from "@/types/portfolio-analysis";

import { monthColumns } from "../_dashboard/chart-parts";
import { useScrub } from "../_dashboard/use-scrub";
import { formatSigned } from "./asset-format";

interface GrowthCardProps {
  /** Os meses do gráfico, do mais antigo para o escolhido no topo. */
  history: WealthPoint[];
  growth: WealthGrowth;
  className?: string;
}

/** Altura, em px, do maior mês: o total escrito em cima cabe no que sobra da coluna. */
const SCALE = 168;
const whole = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });

function describeGrowth({ from, amount }: WealthGrowth): string {
  if (from === null) return "Quanto você juntou, mês a mês";
  const name = monthName(from);
  if (amount === 0) return `Você tem o mesmo que em ${name}`;
  return amount > 0
    ? `Você juntou mais ${formatCurrencyBRL(amount)} desde ${name}`
    : `Você tem ${formatCurrencyBRL(-amount)} a menos que em ${name}`;
}

function Figure({ label, value, dot }: { label: string; value: string; dot?: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <dt className="flex items-center gap-2 text-[13px] text-muted">
        {dot && <span aria-hidden className={cn("h-2.5 w-2.5 flex-none rounded-[3px]", dot)} />}
        {label}
      </dt>
      <dd className="money text-[17px] font-bold text-ink sm:text-[20px]">{value}</dd>
    </div>
  );
}

/**
 * O patrimônio mês a mês: a reserva embaixo e os ativos em cima, pelo que custaram. A leitura fica num lugar fixo acima
 * das barras, no mês apontado ou no último, e serve de legenda.
 */
export const GrowthCard = memo(function GrowthCard({ history, growth, className }: GrowthCardProps) {
  const scrub = useScrub(history.length);
  const max = Math.max(1, ...history.map((point) => point.total));
  const activeIndex = scrub.index ?? history.length - 1;
  const active = history[activeIndex];
  if (!active) return null;

  const previous = history[activeIndex - 1];
  // No mês em que a reserva entra, a diferença seria o saldo inteiro, e não o que se juntou nele.
  const change =
    active.month === growth.reserveStart ? "reserva entrou" : previous ? formatSigned(round2(active.total - previous.total)) : "–";

  return (
    <Card id="patrimonio-mes-a-mes" className={cn("@container flex flex-col gap-6", className)}>
      <CardTitle
        icon={TrendingUp}
        title={describeGrowth(growth)}
        subtitle="Os ativos entram pelo preço que você pagou, e a reserva, pela estimativa do CDI."
      />

      <dl className="grid grid-cols-2 gap-x-6 gap-y-3 @2xl:grid-cols-4">
        <Figure label={capitalize(monthLabel(active.month))} value={formatCurrencyBRL(active.total)} />
        <Figure label="No mês" value={change} />
        <Figure label="Ativos" value={formatCurrencyBRL(active.assetsAtCost)} dot="bg-slice-2" />
        <Figure label="Reserva" value={formatCurrencyBRL(active.reserve)} dot="bg-asset-reserve" />
      </dl>

      <div className="grid touch-pan-y select-none" style={monthColumns(history.length)} {...scrub.handlers}>
        {history.map((point, index) => (
          <button
            key={point.month}
            type="button"
            aria-label={`${monthLabel(point.month)}: ${formatCurrencyBRL(point.total)}, ativos ${formatCurrencyBRL(point.assetsAtCost)}, reserva ${formatCurrencyBRL(point.reserve)}`}
            onFocus={(event) => event.target.matches(":focus-visible") && scrub.setIndex(index)}
            className={cn(
              "flex min-w-0 cursor-default flex-col items-center gap-2 rounded-[10px] px-0.5 pt-1 pb-1.5 @3xl:px-1",
              scrub.index === index && "bg-ink/[0.06]"
            )}
          >
            <span aria-hidden className="flex h-[168px] w-full flex-col items-center justify-end gap-1.5 @3xl:h-[196px]">
              {point.total > 0 && (
                <span className="money hidden text-[14px] font-bold text-ink @3xl:block">{whole.format(point.total)}</span>
              )}
              <span
                className={cn(
                  "motion-size flex w-full flex-none flex-col-reverse gap-0.5 overflow-hidden rounded-t-[8px] rounded-b-[4px]",
                  point.total === 0 && "bg-track"
                )}
                // Um mês sem nada ainda mostra um traço no chão; com valor, a barra nunca some por ser pequena.
                style={{ height: `${Math.max(3, (point.total / max) * SCALE)}px` }}
              >
                {point.reserve > 0 && <span className="min-h-0 basis-0 bg-asset-reserve" style={{ flexGrow: point.reserve }} />}
                {point.assetsAtCost > 0 && <span className="min-h-0 basis-0 bg-slice-2" style={{ flexGrow: point.assetsAtCost }} />}
              </span>
            </span>
            <span
              aria-hidden
              className={cn("text-[11px] @md:text-[12px] @3xl:text-[14px]", index === history.length - 1 ? "font-bold text-ink" : "text-muted")}
            >
              {monthName(point.month).slice(0, 3)}
            </span>
          </button>
        ))}
      </div>

      {growth.reserveStart && (
        <p className="text-[13px] text-muted">
          A reserva aparece a partir de {monthName(growth.reserveStart)}, o mês do primeiro saldo que você informou. A conta
          do título começa nele.
        </p>
      )}
    </Card>
  );
});
