"use client";

import { memo } from "react";
import { TrendingUp } from "lucide-react";

import { BigMoney } from "@/components/ui/big-money";
import { Card } from "@/components/ui/card";
import { monthName, monthShortLabel } from "@/lib/month";
import { cn, formatCurrencyBRL, round2 } from "@/lib/utils";
import type { WealthPoint } from "@/types/portfolio-analysis";

import { formatSigned } from "./asset-format";
import { MiniBars, type MiniBarColumn } from "./mini-bars";
import { PanelHeader } from "./panel-header";

/** Pelo menos tantos meses no gráfico, mesmo para quem começou há pouco: poucas barras soltas parecem vazias. */
const MIN_MONTHS = 6;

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
 * Quanto se juntou ao longo dos meses: os ativos pelo que custaram e a reserva estimada. O app não guarda cotação do
 * passado, então isto mostra o dinheiro que entrou, não quanto ele valia.
 */
export const WealthCard = memo(function WealthCard({ history, className }: { history: WealthPoint[]; className?: string }) {
  const last = history.at(-1);
  const firstIndex = history.findIndex((point) => point.total > 0);
  const shown = firstIndex === -1 ? [] : history.slice(Math.min(firstIndex, history.length - MIN_MONTHS));
  const first = shown[0];

  const columns: MiniBarColumn[] = shown.map((point) => ({
    key: point.month,
    label: monthName(point.month).slice(0, 3),
    description: `${monthShortLabel(point.month)}: ativos ${formatCurrencyBRL(point.assetsAtCost)}, reserva ${formatCurrencyBRL(point.reserve)}`,
    segments: [
      { value: point.assetsAtCost, className: "bg-slice-1" },
      { value: point.reserve, className: "bg-slice-rest" },
    ],
  }));

  return (
    <Card id="evolucao" className={cn("flex flex-col gap-[18px] sm:p-7", className)}>
      <PanelHeader title="Evolução" icon={TrendingUp} aside={last ? `até ${monthName(last.month)}` : undefined} />

      {last && first ? (
        <>
          <div className="flex flex-col gap-1.5">
            <p className="text-[14px] text-muted">Juntado até {monthName(last.month)}</p>
            <p className="display text-[clamp(32px,3vw,36px)] leading-none tracking-[-0.035em] text-ink">
              <BigMoney value={last.total} />
            </p>
            {last.month !== first.month && (
              <p className="money text-[13px] text-muted">
                {formatSigned(round2(last.total - first.total))} desde {monthName(first.month)}
              </p>
            )}
          </div>

          <MiniBars
            key={last.month}
            title="Mês a mês"
            columns={columns}
            selectedIndex={columns.length - 1}
            height={110}
            readout={(index) => {
              const point = index === null ? null : shown[index];
              return point ? `${monthShortLabel(point.month)}: ${formatCurrencyBRL(point.total)}` : null;
            }}
          />

          <dl className="flex flex-col gap-2 border-t border-line pt-3.5 text-[14px] text-muted">
            <LegendRow dot="bg-slice-1" label="Ativos, pelo que custaram" value={last.assetsAtCost} />
            <LegendRow dot="bg-slice-rest" label="Reserva a CDI, estimada" value={last.reserve} />
          </dl>
        </>
      ) : (
        <div className="flex flex-1 items-center justify-center rounded-[20px] border border-dashed border-ink/20 px-4 py-8 text-center">
          <p className="max-w-sm text-[13px] text-muted">Nada juntado nos meses até aqui.</p>
        </div>
      )}

      <p className="mt-auto text-[12px] leading-relaxed text-muted">
        Os ativos entram pelo preço pago (o app não guarda a cotação de meses passados), então a alta ou queda do mercado
        não aparece; o valor de hoje está em “Ativos valem hoje”. A reserva é a estimativa pelo CDI.
      </p>
    </Card>
  );
});
