"use client";

import { monthLabel } from "@/lib/month";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import * as chartService from "@/services/chart.service";
import type { ForecastMonth } from "@/types/expense";
import type { MonthBalance } from "@/types/income";
import type { MonthKey } from "@/types/month";

import { AxisTicks, GridLines, MonthAxis, OpenMonthButton, monthColumns } from "./chart-parts";
import { useScrub } from "./use-scrub";

interface ForecastChartProps {
  forecast: ForecastMonth[];
  /** Na mesma ordem de `forecast`. */
  balances: MonthBalance[];
  selectedMonth: MonthKey;
  onSelectMonth: (month: MonthKey) => void;
}

function ReadoutValue({ label, value, keyClassName }: { label: string; value: string; keyClassName: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className={cn("flex-none rounded-[2px]", keyClassName)} />
      <dt className="text-muted">{label}</dt>
      <dd className="money font-bold text-ink">{value}</dd>
    </div>
  );
}

interface ReadoutProps {
  item: ForecastMonth;
  balance: MonthBalance | undefined;
  hasIncome: boolean;
  isOpen: boolean;
  onOpen: () => void;
  /** Algum mês da janela tem avulsos: a legenda fica fixa enquanto o dedo passa. */
  hasSingles: boolean;
}

/** O painel acima do gráfico: os números do mês apontado. Também é a legenda das cores. */
function Readout({ item, balance, hasIncome, hasSingles, isOpen, onOpen }: ReadoutProps) {
  const income = balance?.income ?? null;
  const result = balance?.balance ?? null;

  return (
    <div className="rounded-md bg-sunken px-3 py-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[12px] text-muted">{monthLabel(item.month)}</p>
        <OpenMonthButton hidden={isOpen} onClick={onOpen} />
      </div>
      <div className="flex flex-wrap items-baseline gap-x-2.5">
        <p className="money text-[21px] font-bold leading-tight text-ink">{formatCurrencyBRL(item.total)}</p>
        {result !== null && (
          <p className={cn("text-[12px] font-semibold", result >= 0 ? "text-good" : "text-bad")}>
            {result >= 0 ? "sobram" : "faltam"} {formatCurrencyBRL(Math.abs(result))}
          </p>
        )}
      </div>
      <dl className="mt-1 flex flex-wrap gap-x-3.5 gap-y-0.5 text-[11.5px]">
        <ReadoutValue label="Fixos" value={formatCurrencyBRL(item.fixedTotal)} keyClassName="h-2 w-2 bg-accent" />
        <ReadoutValue
          label="Parcelas"
          value={formatCurrencyBRL(item.installmentTotal)}
          keyClassName="h-2 w-2 bg-parcel"
        />
        {hasSingles && (
          <ReadoutValue label="Avulsos" value={formatCurrencyBRL(item.singleTotal)} keyClassName="h-2 w-2 bg-single" />
        )}
        {hasIncome && (
          <ReadoutValue
            label="Renda"
            value={income === null ? "—" : formatCurrencyBRL(income)}
            keyClassName="h-0.5 w-3 bg-ink"
          />
        )}
      </dl>
      <p className="mt-1 h-4 truncate text-[11.5px] text-muted">
        {item.ending.length > 0
          ? `Última parcela de ${item.ending.map((occurrence) => occurrence.expense.name).join(", ")}`
          : "Nenhuma parcela termina neste mês"}
      </p>
    </div>
  );
}

/** A renda como degraus sobre as colunas, no mesmo eixo: coluna acima da linha é mês que não fecha. */
function IncomeLine({ balances, toPercent }: { balances: MonthBalance[]; toPercent: (value: number) => number }) {
  let path = "";
  balances.forEach(({ income }, index) => {
    if (income === null) return;
    const y = 100 - toPercent(income);
    const continues = index > 0 && balances[index - 1].income !== null;
    path += `${continues ? "L" : "M"}${index} ${y}H${index + 1}`;
  });
  if (!path) return null;

  return (
    <svg
      viewBox={`0 0 ${balances.length} 100`}
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
      aria-hidden
    >
      {/* O contorno da cor do card separa a linha das colunas que ela cruza. */}
      <path d={path} fill="none" stroke="var(--surface)" strokeWidth="4.5" vectorEffect="non-scaling-stroke" />
      <path d={path} fill="none" stroke="var(--ink)" strokeWidth="1.75" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/**
 * Colunas empilhadas: quanto cada mês já tem comprometido. Arrastar o dedo (ou passar o mouse) mostra os
 * números no painel; clicar com o mouse, ou "Abrir mês", troca o mês da página.
 */
export function ForecastChart({ forecast, balances, selectedMonth, onSelectMonth }: ForecastChartProps) {
  const count = forecast.length;
  const scrub = useScrub(count);
  const selectedIndex = forecast.findIndex((item) => item.month === selectedMonth);
  const shownIndex = scrub.index ?? Math.max(selectedIndex, 0);
  const shown = forecast[shownIndex];
  const scale = chartService.getAxisScale(
    Math.max(...forecast.map((item) => item.total), ...balances.map((item) => item.income ?? 0)),
    4
  );
  const toPercent = (value: number) => (value / scale.max) * 100;
  const warnings = new Set(balances.filter((item) => (item.balance ?? 0) < 0).map((item) => item.month));

  function open(month: MonthKey) {
    scrub.setIndex(null);
    onSelectMonth(month);
  }

  return (
    <div className="flex flex-1 flex-col [--chart-gutter:2.25rem]">
      {shown && (
        <Readout
          item={shown}
          balance={balances[shownIndex]}
          hasIncome={balances.some((item) => item.income !== null)}
          hasSingles={forecast.some((item) => item.singleTotal > 0)}
          isOpen={shown.month === selectedMonth}
          onOpen={() => open(shown.month)}
        />
      )}

      <div className="mt-3 flex min-h-40 flex-1 pt-1">
        <AxisTicks ticks={scale.ticks} toPercent={toPercent} />
        <div className="relative min-w-0 flex-1">
          <GridLines ticks={scale.ticks} toPercent={toPercent} />
          <div className="absolute inset-0 grid touch-pan-y select-none" style={monthColumns(count)} {...scrub.handlers}>
            {forecast.map((item, index) => {
              const { income, balance } = balances[index] ?? { income: null, balance: null };
              const dimmed = scrub.index !== null && scrub.index !== index;
              return (
                <button
                  key={item.month}
                  type="button"
                  onClick={(event) => scrub.opensOnClick(event) && open(item.month)}
                  onFocus={(event) => event.target.matches(":focus-visible") && scrub.setIndex(index)}
                  aria-current={item.month === selectedMonth ? "date" : undefined}
                  aria-label={`${monthLabel(item.month)}: ${formatCurrencyBRL(item.total)}, sendo ${formatCurrencyBRL(item.fixedTotal)} fixos e ${formatCurrencyBRL(item.installmentTotal)} em parcelas${item.singleTotal > 0 ? `, mais ${formatCurrencyBRL(item.singleTotal)} avulsos` : ""}${income === null || balance === null ? "" : balance >= 0 ? `. Sobram ${formatCurrencyBRL(balance)}` : `. Faltam ${formatCurrencyBRL(-balance)}`}`}
                  className={cn(
                    "relative flex h-full min-w-0 cursor-pointer items-end justify-center",
                    index === shownIndex ? "bg-ink/[0.07]" : item.month === selectedMonth && "bg-ink/[0.035]"
                  )}
                >
                  {/* Altura proporcional ao total; dentro dela, as partes separadas por 2px. */}
                  <span
                    className={cn(
                      "flex w-[64%] max-w-6 flex-col-reverse gap-0.5 overflow-hidden rounded-t-[4px] transition-[height,opacity] duration-500",
                      dimmed && "opacity-55"
                    )}
                    style={{ height: `${toPercent(item.total)}%` }}
                  >
                    {item.fixedTotal > 0 && (
                      <span className="min-h-0 basis-0 bg-accent" style={{ flexGrow: item.fixedTotal }} />
                    )}
                    {item.installmentTotal > 0 && (
                      <span className="min-h-0 basis-0 bg-parcel" style={{ flexGrow: item.installmentTotal }} />
                    )}
                    {item.singleTotal > 0 && (
                      <span className="min-h-0 basis-0 bg-single" style={{ flexGrow: item.singleTotal }} />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
          <IncomeLine balances={balances} toPercent={toPercent} />
        </div>
      </div>

      <MonthAxis months={forecast.map((item) => item.month)} selectedMonth={selectedMonth} warnings={warnings} />
    </div>
  );
}
