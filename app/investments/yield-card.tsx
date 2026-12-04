"use client";

import { TrendingUp } from "lucide-react";

import { BigMoney } from "@/components/ui/big-money";
import { Card, CardHeader } from "@/components/ui/card";
import { monthLabel, monthShortLabel } from "@/lib/month";
import { cn, formatCurrencyBRL, round2 } from "@/lib/utils";
import * as chartService from "@/services/chart.service";
import type { PortfolioSummary, YieldPoint } from "@/types/investment";

import { AxisTicks, GridLines, MonthAxis, monthColumns } from "../_dashboard/chart-parts";
import { useScrub } from "../_dashboard/use-scrub";

interface YieldCardProps {
  summary: PortfolioSummary;
  /** Do mês escolhido no topo em diante. */
  projection: YieldPoint[];
  cdiRate: number;
  className?: string;
}

/**
 * Quanto o rendimento já somou até o fim de cada mês, uma coluna por mês: embaixo o que fica com você, em cima a
 * mordida do imposto de renda, que encolhe quando o prazo passa de faixa.
 */
function YieldChart({ projection }: { projection: YieldPoint[] }) {
  const count = projection.length;
  const scrub = useScrub(count);
  // Em repouso, o painel mostra o fim do período.
  const shownIndex = scrub.index ?? count - 1;
  const shown = projection[shownIndex];
  const scale = chartService.getAxisScale(Math.max(...projection.map((point) => point.accumulatedYield)), 4);
  const toPercent = (value: number) => (value / scale.max) * 100;
  const tax = round2(shown.accumulatedYield - shown.netAccumulatedYield);

  return (
    <div className="flex flex-1 flex-col [--chart-gutter:2.75rem]">
      <div className="rounded-[20px] bg-sunken px-[18px] py-4">
        <p className="text-[13px] text-muted">Até o fim de {monthShortLabel(shown.month)}, rende</p>
        <p className="display mt-0.5 text-[clamp(32px,3.4vw,40px)] leading-tight text-ink">
          <BigMoney value={shown.accumulatedYield} instant />
        </p>
        <p className="money mt-0.5 text-[13px] text-muted">Saldo de {formatCurrencyBRL(shown.total)}</p>
        {/* O painel também é a legenda das cores. */}
        <dl className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 border-t border-line pt-3 text-[13px]">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 flex-none rounded-[3px] border border-lime-line bg-lime" aria-hidden />
            <dt className="text-muted">Fica com você</dt>
            <dd className="money font-semibold text-ink">{formatCurrencyBRL(shown.netAccumulatedYield)}</dd>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 flex-none rounded-[3px] bg-planned" aria-hidden />
            <dt className="text-muted">Imposto de renda</dt>
            <dd className="money font-semibold text-ink">{formatCurrencyBRL(tax)}</dd>
          </div>
        </dl>
      </div>

      <div className="relative mt-6 flex min-h-40 flex-1">
        <AxisTicks ticks={scale.ticks} toPercent={toPercent} />
        <div className="relative min-w-0 flex-1">
          <GridLines ticks={scale.ticks} toPercent={toPercent} />
          <div className="absolute inset-0 grid touch-pan-y select-none" style={monthColumns(count)} {...scrub.handlers}>
            {projection.map((point, index) => (
              <button
                key={point.month}
                type="button"
                onFocus={(event) => event.target.matches(":focus-visible") && scrub.setIndex(index)}
                aria-label={`${monthLabel(point.month)}: rendimento somado ${formatCurrencyBRL(point.accumulatedYield)}; saldo ${formatCurrencyBRL(point.total)}`}
                className={cn("relative h-full min-w-0", scrub.index === index && "bg-ink/[0.06]")}
              >
                <span
                  aria-hidden
                  className="absolute bottom-0 left-1/2 flex w-[76%] max-w-9 -translate-x-1/2 flex-col-reverse gap-0.5 overflow-hidden rounded-t-[7px] rounded-b-[2px] motion-size"
                  style={{ height: `${toPercent(point.accumulatedYield)}%` }}
                >
                  <span
                    // O mês apontado fica no verde mais forte; os outros, em verde-limão.
                    className={cn("min-h-0 basis-0 motion-size", index === shownIndex ? "bg-surplus" : "bg-lime")}
                    style={{ flexGrow: point.netAccumulatedYield }}
                  />
                  <span
                    className="min-h-0 basis-0 bg-planned motion-size"
                    style={{ flexGrow: point.accumulatedYield - point.netAccumulatedYield }}
                  />
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <MonthAxis months={projection.map((point) => point.month)} selectedMonth={projection[0].month} />
    </div>
  );
}

/** Quanto o dinheiro guardado rende no mês e nos próximos. */
export function YieldCard({ summary, projection, cdiRate, className }: YieldCardProps) {
  const hasYield = projection.some((point) => point.accumulatedYield > 0);

  return (
    <Card id="rendimento" className={cn("flex flex-col", className)}>
      <CardHeader icon={TrendingUp} title="Rendimento" aside={`próximos ${projection.length} meses`} />

      <dl className="mb-4 grid grid-cols-2 gap-x-4">
        <div className="min-w-0">
          <dt className="text-[13px] text-muted">No mês, bruto</dt>
          <dd className="display mt-0.5 text-[25px] leading-tight text-ink">
            <BigMoney value={summary.monthYield} />
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="text-[13px] text-muted">No mês, sem o IR</dt>
          <dd className="display mt-0.5 text-[25px] leading-tight text-ink">
            <BigMoney value={summary.netMonthYield} />
          </dd>
        </div>
      </dl>

      {hasYield ? (
        <YieldChart key={summary.month} projection={projection} />
      ) : (
        <div className="flex flex-1 items-center justify-center rounded-[20px] border border-dashed border-ink/20 px-4 py-10 text-center">
          <p className="max-w-sm text-[13px] text-muted">Nenhum rendimento neste período.</p>
        </div>
      )}

      <p className="mt-3 text-[12px] text-faint">
        Estimativa com o CDI a {String(cdiRate).replace(".", ",")}% ao ano e 21 dias úteis por mês, sem novos valores.
        IR pela tabela regressiva, contado do mês em que cada valor foi anotado; não considera IOF. LCI e LCA não pagam
        IR.
      </p>
    </Card>
  );
}
