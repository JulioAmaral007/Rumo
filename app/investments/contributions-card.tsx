"use client";

import { HandCoins } from "lucide-react";

import { BigMoney } from "@/components/ui/big-money";
import { Card, CardHeader } from "@/components/ui/card";
import { monthName, monthShortLabel } from "@/lib/month";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import * as chartService from "@/services/chart.service";
import type { ContributionSummary } from "@/types/asset";

import { AxisTicks, GridLines, MonthAxis, monthColumns } from "../_dashboard/chart-parts";
import { useScrub } from "../_dashboard/use-scrub";

/** Os 12 meses até o escolhido, uma coluna cada: o que se comprou em ativos. */
function ContributionChart({ summary }: { summary: ContributionSummary }) {
  const { history } = summary;
  const count = history.length;
  const scrub = useScrub(count);
  // Em repouso, o painel mostra o mês escolhido no topo: o último.
  const shownIndex = scrub.index ?? count - 1;
  const shown = history[shownIndex];
  const scale = chartService.getAxisScale(Math.max(...history.map((item) => item.bought)), 3);
  const toPercent = (value: number) => (value / scale.max) * 100;

  return (
    <div className="[--chart-gutter:2.75rem]">
      <div className="rounded-[20px] bg-sunken px-[18px] py-4">
        <p className="text-[13px] text-muted">Aportado em {monthShortLabel(shown.month)}</p>
        <p className="display mt-0.5 text-[clamp(32px,3.4vw,40px)] leading-tight text-ink">
          <BigMoney value={shown.bought} instant />
        </p>
        <p className="mt-0.5 text-[13px] text-muted">
          {shown.sold > 0
            ? `Também vendeu ${formatCurrencyBRL(shown.sold)} no mês`
            : shown.bought > 0
              ? "Compras do mês, de todos os ativos"
              : "Nenhuma compra no mês"}
        </p>
      </div>

      <div className="relative mt-6 flex h-40">
        <AxisTicks ticks={scale.ticks} toPercent={toPercent} />
        <div className="relative min-w-0 flex-1">
          <GridLines ticks={scale.ticks} toPercent={toPercent} />
          <div className="absolute inset-0 grid touch-pan-y select-none" style={monthColumns(count)} {...scrub.handlers}>
            {history.map((item, index) => (
              <button
                key={item.month}
                type="button"
                onFocus={(event) => event.target.matches(":focus-visible") && scrub.setIndex(index)}
                aria-label={`${monthShortLabel(item.month)}: aportado ${formatCurrencyBRL(item.bought)}`}
                className={cn("relative h-full min-w-0", scrub.index === index && "bg-ink/[0.06]")}
              >
                <span
                  aria-hidden
                  className={cn(
                    "absolute bottom-0 left-1/2 w-[76%] max-w-9 -translate-x-1/2 rounded-t-[7px] rounded-b-[2px] motion-size",
                    index === shownIndex ? "bg-surplus" : "bg-lime"
                  )}
                  // Um mês com compra sempre aparece, mesmo pequena perto dos outros.
                  style={{ height: item.bought > 0 ? `max(${toPercent(item.bought)}%, 3px)` : "0%" }}
                />
              </button>
            ))}
          </div>
        </div>
      </div>

      <MonthAxis months={history.map((item) => item.month)} selectedMonth={history[count - 1].month} />
    </div>
  );
}

/** O ritmo de aporte: quanto se comprou em ativos mês a mês, nos 12 meses até o escolhido no topo. */
export function ContributionsCard({ summary, className }: { summary: ContributionSummary; className?: string }) {
  const { month, total, average, activeMonths, buyingMonths, streak } = summary;

  return (
    <Card id="aportes" className={cn("flex flex-col", className)}>
      <CardHeader icon={HandCoins} title="Aportes" aside={`até ${monthName(month)}`} />

      {total > 0 ? (
        <>
          <ContributionChart key={month} summary={summary} />
          <p className="mt-3 text-[13px] text-muted">
            <strong className="money font-semibold text-ink">{formatCurrencyBRL(total)}</strong> comprados nesses 12
            meses · média de <strong className="money font-semibold text-ink">{formatCurrencyBRL(average)}</strong> por
            mês
            {activeMonths < 12 && ` (desde o primeiro aporte, há ${activeMonths} ${activeMonths === 1 ? "mês" : "meses"})`}.
          </p>
          <p className="mt-1 text-[13px] text-muted">
            Comprou em <strong className="font-semibold text-ink">{buyingMonths}</strong> de {activeMonths}{" "}
            {activeMonths === 1 ? "mês" : "meses"}
            {streak >= 2 && (
              <>
                {" · "}
                <strong className="font-semibold text-ink">{streak}</strong> meses seguidos
              </>
            )}
            .
          </p>
        </>
      ) : (
        <div className="flex flex-1 items-center justify-center rounded-[20px] border border-dashed border-ink/20 px-4 py-10 text-center">
          <p className="max-w-sm text-[13px] text-muted">Nenhuma compra de ativos nos 12 meses até {monthName(month)}.</p>
        </div>
      )}

      <p className="mt-auto pt-3 text-[12px] text-faint">
        Soma das compras de cada mês (quantidade × preço, sem corretagem). O dinheiro guardado não entra: ali só se
        anota o saldo.
      </p>
    </Card>
  );
}
