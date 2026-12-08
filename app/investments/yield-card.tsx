"use client";

import { useMemo } from "react";
import { TrendingUp } from "lucide-react";

import { BigMoney } from "@/components/ui/big-money";
import { Card } from "@/components/ui/card";
import { monthLabel, monthName, monthShortLabel } from "@/lib/month";
import { cn, formatCurrencyBRL, round2 } from "@/lib/utils";
import type { YieldPoint } from "@/types/investment";

import { MiniBars, type MiniBarColumn } from "./mini-bars";
import { PanelHeader } from "./panel-header";

interface YieldCardProps {
  /** Do mês escolhido no topo em diante. */
  projection: YieldPoint[];
  cdiRate: number;
  className?: string;
}

/** Uma linha da legenda do fim do período: a cor, o nome e o valor. */
function LegendRow({ dot, label, value }: { dot: string; label: string; value: number }) {
  return (
    <div className="flex items-center gap-2">
      <dt className="flex flex-1 items-center gap-2">
        <span className={cn("h-2.5 w-2.5 flex-none rounded-[3px]", dot)} aria-hidden />
        {label}
      </dt>
      <dd className="money font-semibold text-ink">{formatCurrencyBRL(value)}</dd>
    </div>
  );
}

/**
 * Quanto o dinheiro guardado rende nos próximos meses: uma coluna por mês com o rendimento somado até ali, embaixo o que
 * fica com você e em cima a mordida do imposto de renda, que encolhe quando o prazo passa de faixa.
 */
export function YieldCard({ projection, cdiRate, className }: YieldCardProps) {
  const last = projection.at(-1);
  const hasYield = projection.some((point) => point.accumulatedYield > 0);

  const columns = useMemo<MiniBarColumn[]>(
    () =>
      projection.map((point) => ({
        key: point.month,
        label: monthName(point.month).slice(0, 3),
        description: `${monthLabel(point.month)}: rendimento somado ${formatCurrencyBRL(point.accumulatedYield)}; saldo ${formatCurrencyBRL(point.total)}`,
        segments: [
          { value: point.netAccumulatedYield, className: "bg-slice-1" },
          { value: round2(point.accumulatedYield - point.netAccumulatedYield), className: "bg-planned" },
        ],
      })),
    [projection]
  );

  return (
    <Card id="rendimento" className={cn("flex flex-col gap-[18px] sm:p-7", className)}>
      <PanelHeader
        title={`Reserva em ${projection.length} meses`}
        icon={TrendingUp}
        aside={last ? `até ${monthShortLabel(last.month)}` : undefined}
      />

      {last && hasYield ? (
        <>
          <div className="flex flex-col gap-1.5">
            <p className="text-[14px] text-muted">Deve render</p>
            <p className="display text-[clamp(32px,3vw,36px)] leading-none tracking-[-0.035em] text-ink">
              <BigMoney value={last.accumulatedYield} />
            </p>
            <p className="money text-[13px] text-muted">Saldo final estimado de {formatCurrencyBRL(last.total)}</p>
          </div>

          <MiniBars
            key={projection[0].month}
            title="Rendimento somado"
            columns={columns}
            selectedIndex={0}
            height={110}
            readout={(index) => {
              const point = index === null ? null : projection[index];
              return point ? `${monthShortLabel(point.month)}: ${formatCurrencyBRL(point.accumulatedYield)}` : null;
            }}
          />

          <dl className="flex flex-col gap-2 border-t border-line pt-3.5 text-[14px] text-muted">
            <LegendRow dot="bg-slice-1" label="Fica com você" value={last.netAccumulatedYield} />
            <LegendRow dot="bg-planned" label="Imposto de renda" value={round2(last.accumulatedYield - last.netAccumulatedYield)} />
          </dl>
        </>
      ) : (
        <div className="flex flex-1 items-center justify-center rounded-[20px] border border-dashed border-ink/20 px-4 py-8 text-center">
          <p className="max-w-sm text-[13px] text-muted">Nenhum rendimento neste período.</p>
        </div>
      )}

      <p className="mt-auto text-[12px] leading-relaxed text-muted">
        Estimativa com o CDI a {String(cdiRate).replace(".", ",")}% ao ano e 21 dias úteis por mês, sem novos depósitos. IR
        pela tabela regressiva, contado do mês em que cada valor foi anotado; não considera IOF. LCI e LCA não pagam IR.
      </p>
    </Card>
  );
}
