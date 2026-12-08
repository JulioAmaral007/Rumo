"use client";

import { HandCoins } from "lucide-react";

import { BigMoney } from "@/components/ui/big-money";
import { Card } from "@/components/ui/card";
import { monthName, monthShortLabel } from "@/lib/month";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import type { ContributionSummary } from "@/types/asset";

import { MiniBars, type MiniBarColumn } from "./mini-bars";
import { PanelHeader } from "./panel-header";

/** Pelo menos tantos meses no gráfico, mesmo para quem começou há pouco: poucas barras soltas parecem vazias. */
const MIN_MONTHS = 6;

/** O ritmo de aporte: quanto se comprou em ativos mês a mês, até o mês escolhido no topo. */
export function ContributionsCard({ summary, className }: { summary: ContributionSummary; className?: string }) {
  const { month, history, total, average, activeMonths, buyingMonths, streak } = summary;
  const shown = history.slice(-Math.max(activeMonths, MIN_MONTHS));
  const bought = history.at(-1)?.bought ?? 0;

  const columns: MiniBarColumn[] = shown.map((item) => ({
    key: item.month,
    label: monthName(item.month).slice(0, 3),
    description: `${monthShortLabel(item.month)}: aportado ${formatCurrencyBRL(item.bought)}`,
    // O mês escolhido ganha a cor de destaque; os outros, o verde da página.
    segments: [{ value: item.bought, className: item.month === month ? "bg-lime" : "bg-slice-1" }],
  }));

  return (
    <Card id="aportes" className={cn("flex flex-col gap-[18px] sm:p-7", className)}>
      <PanelHeader title="Aportes" icon={HandCoins} aside={`até ${monthName(month)}`} />

      {total > 0 ? (
        <>
          <div className="flex flex-col gap-1.5">
            <p className="text-[14px] text-muted">Aportado em {monthName(month)}</p>
            <p className="display text-[clamp(32px,3vw,36px)] leading-none tracking-[-0.035em] text-ink">
              <BigMoney value={bought} />
            </p>
          </div>

          <MiniBars
            key={month}
            title={`Desde ${monthName(shown[0].month)}`}
            columns={columns}
            selectedIndex={columns.length - 1}
            height={110}
            readout={(index) => {
              const item = index === null ? null : shown[index];
              if (!item) return null;
              return `${monthShortLabel(item.month)}: ${formatCurrencyBRL(item.bought)}${
                item.sold > 0 ? ` · vendeu ${formatCurrencyBRL(item.sold)}` : ""
              }`;
            }}
          />

          <dl className="flex flex-col gap-2 border-t border-line pt-3.5 text-[14px] text-muted">
            <div className="flex justify-between gap-3">
              <dt>Total em 12 meses</dt>
              <dd className="money font-semibold text-ink">{formatCurrencyBRL(total)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt>Média por mês</dt>
              <dd className="money font-semibold text-ink">{formatCurrencyBRL(average)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt>Meses com aporte</dt>
              <dd className="font-semibold text-ink">
                {buyingMonths} de {activeMonths}
                {streak >= 2 && ` · ${streak} seguidos`}
              </dd>
            </div>
          </dl>
        </>
      ) : (
        <div className="flex flex-1 items-center justify-center rounded-[20px] border border-dashed border-ink/20 px-4 py-8 text-center">
          <p className="max-w-sm text-[13px] text-muted">Nenhuma compra de ativos nos 12 meses até {monthName(month)}.</p>
        </div>
      )}

      <p className="mt-auto text-[12px] leading-relaxed text-muted">
        Soma das compras de cada mês, sem corretagem. O que vai para a reserva não entra aqui: ali só se anota o saldo.
      </p>
    </Card>
  );
}
