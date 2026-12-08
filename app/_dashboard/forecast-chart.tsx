"use client";

import { monthName, parseMonthKey } from "@/lib/month";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import * as chartService from "@/services/chart.service";
import * as incomeService from "@/services/income.service";
import type { ForecastMonth } from "@/types/expense";
import type { MonthBalance } from "@/types/income";
import type { MonthKey } from "@/types/month";

import { MonthAxis, monthColumns } from "./chart-parts";
import { ForecastHeadline } from "./forecast-headline";
import { useScrub } from "./use-scrub";

interface ForecastChartProps {
  forecast: ForecastMonth[];
  /** Na mesma ordem de `forecast`. */
  balances: MonthBalance[];
  /** Quanto vale um dia normal de trabalho. */
  dailyPlan: number;
}

const wholeNumber = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });

function longLabel(month: MonthKey): string {
  const name = monthName(month);
  return `${name.charAt(0).toUpperCase()}${name.slice(1)} de ${parseMonthKey(month).year}`;
}

/** O valor sobre a coluna só aparece quando as colunas têm largura para ele; senão, fica no quadro de cima. */
function valueVisibility(count: number): { column: string; legend: string } {
  if (count <= 6) return { column: "block", legend: "inline" };
  if (count <= 12) return { column: "hidden @[33rem]:block", legend: "hidden @[33rem]:inline" };
  return { column: "hidden", legend: "hidden" };
}

/** O espaço entre as colunas diminui conforme elas aumentam em número. */
function columnPadding(count: number): string {
  if (count <= 6) return "px-1.5";
  return count <= 12 ? "px-0.5 sm:px-1" : "px-px";
}

function describeColumn(item: ForecastMonth, { income, balance }: MonthBalance): string {
  const singles = item.singleTotal > 0 ? `, mais ${formatCurrencyBRL(item.singleTotal)} avulsos` : "";
  const result =
    income === null || balance === null
      ? ""
      : balance >= 0
        ? `. Sobram ${formatCurrencyBRL(balance)}`
        : `. Faltam ${formatCurrencyBRL(-balance)}`;
  return `${longLabel(item.month)}: ${formatCurrencyBRL(item.total)}, sendo ${formatCurrencyBRL(item.fixedTotal)} fixos e ${formatCurrencyBRL(item.installmentTotal)} em parcelas${singles}${result}`;
}

interface ColumnProps {
  item: ForecastMonth;
  balance: MonthBalance;
  /** O maior valor da janela: a coluna cheia. */
  max: number;
  labelClassName: string;
  dimmed: boolean;
}

/**
 * A renda do mês numa coluna: fixos, parcelas e avulsos embaixo e a sobra por cima; o topo é a renda. Quando
 * os gastos passam dela, a coluna sobe além: um traço mais largo que ela marca onde a renda acaba, e o que
 * passa fica hachurado em âmbar.
 */
function Column({ item, balance: monthBalance, max, labelClassName, dimmed }: ColumnProps) {
  const { income, balance } = monthBalance;
  const toPercent = (value: number) => (value / max) * 100;
  const top = toPercent(Math.max(item.total, income ?? 0));
  const parts = [
    { key: "fixed", amount: item.fixedTotal, className: "bg-accent" },
    { key: "installments", amount: item.installmentTotal, className: "bg-parcel" },
    { key: "singles", amount: item.singleTotal, className: "bg-single" },
    { key: "surplus", amount: Math.max(balance ?? 0, 0), className: "bg-lime" },
  ].filter((part) => part.amount > 0);

  return (
    // A folga em cima guarda o lugar do valor da coluna mais alta.
    <span className="relative mt-6 block w-full max-w-24 flex-1">
      {balance !== null && (
        <span
          className={cn(
            "money motion-size absolute inset-x-0 mb-1.5 whitespace-nowrap text-center text-[11px] font-semibold",
            labelClassName,
            balance >= 0 ? "text-good" : "text-bad"
          )}
          style={{ bottom: `${top}%` }}
        >
          {balance < 0 ? "−" : ""}
          {wholeNumber.format(Math.abs(balance))}
        </span>
      )}
      <span
        className={cn("motion-size absolute inset-x-0 bottom-0 flex flex-col-reverse gap-0.5", dimmed && "opacity-50")}
        style={{ height: `${top}%` }}
      >
        {parts.map((part) => (
          // `flex-col-reverse`: a primeira parte fica no chão e a última no topo.
          <span
            key={part.key}
            className={cn("motion-size min-h-[3px] basis-0 rounded-[3px] last:rounded-t-[6px]", part.className)}
            style={{ flexGrow: part.amount }}
          />
        ))}
      </span>
      {income !== null && income < item.total && (
        <>
          <span
            className={cn(
              "hatch-over motion-size absolute inset-x-0 rounded-t-[6px] border-2 border-bad",
              dimmed && "opacity-50"
            )}
            style={{ bottom: `${toPercent(income)}%`, height: `${toPercent(item.total - income)}%` }}
          />
          <span
            // Sobra para os lados, para não parecer mais uma divisão da coluna.
            className="motion-size absolute -inset-x-0.5 h-[3px] translate-y-1/2 rounded-full bg-ink ring-1 ring-surface"
            style={{ bottom: `${toPercent(income)}%` }}
          />
        </>
      )}
    </span>
  );
}

function LegendKey({ keyClassName, children }: { keyClassName: string; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-1.5">
      <span className={cn("h-2.5 w-2.5 flex-none rounded-[3px]", keyClassName)} aria-hidden />
      <span>{children}</span>
    </li>
  );
}

/**
 * Quanto cada mês já tem comprometido contra a renda e quanto sobra dele, a partir do mês escolhido no topo (a
 * primeira coluna). Arrastar o dedo (ou passar o mouse) mostra os números no quadro de cima; o gráfico não troca o mês.
 */
export function ForecastChart({ forecast, balances, dailyPlan }: ForecastChartProps) {
  const count = forecast.length;
  const scrub = useScrub(count);
  const cumulative = chartService.getCumulative(balances);
  const coverage = incomeService.summarizeCoverage(balances);
  const max = Math.max(1, ...forecast.map((item) => item.total), ...balances.map((item) => item.income ?? 0));
  const warnings = new Set(coverage.shortMonths.map((item) => item.month));
  const hasSingles = forecast.some((item) => item.singleTotal > 0);
  const visibility = valueVisibility(count);
  const until = cumulative[scrub.index ?? count - 1];
  const pointed = scrub.index === null ? null : { item: forecast[scrub.index], balance: balances[scrub.index] };

  return (
    <div className="@container flex flex-1 flex-col [--chart-gutter:0px]">
      {coverage.tightest && until ? (
        <ForecastHeadline until={until} coverage={coverage} count={count} pointed={pointed} />
      ) : (
        <p className="text-[13px] text-muted">Nenhum salário lançado nos meses deste período.</p>
      )}

      <div
        className="mt-5 grid min-h-56 flex-1 touch-pan-y select-none grid-rows-[minmax(0,1fr)]"
        style={monthColumns(count)}
        {...scrub.handlers}
      >
        {forecast.map((item, index) => (
          <button
            key={item.month}
            type="button"
            onFocus={(event) => event.target.matches(":focus-visible") && scrub.setIndex(index)}
            onBlur={() => scrub.setIndex(null)}
            aria-current={index === 0 ? "date" : undefined}
            aria-label={describeColumn(item, balances[index])}
            className={cn("flex h-full min-w-0 flex-col items-center", columnPadding(count))}
          >
            <Column
              item={item}
              balance={balances[index]}
              max={max}
              labelClassName={visibility.column}
              dimmed={scrub.index !== null && scrub.index !== index}
            />
          </button>
        ))}
      </div>

      <MonthAxis months={forecast.map((item) => item.month)} selectedMonth={forecast[0]?.month} warnings={warnings} />

      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-x-6 gap-y-2.5 border-t border-line pt-3.5">
        <ul className="flex flex-wrap gap-x-[18px] gap-y-1.5 text-[13px] text-muted">
          <LegendKey keyClassName="bg-accent">Fixos</LegendKey>
          <LegendKey keyClassName="bg-parcel">Parcelas</LegendKey>
          {hasSingles && <LegendKey keyClassName="bg-single">Avulsos</LegendKey>}
          <LegendKey keyClassName="border border-lime-line bg-lime">
            Sobra <span className={visibility.legend}>(valor no topo)</span>
          </LegendKey>
          {warnings.size > 0 && (
            <LegendKey keyClassName="hatch-over border border-bad">Passa da renda (o traço marca onde ela acaba)</LegendKey>
          )}
        </ul>
        <p className="text-[12px] text-muted">
          Renda: o lançado e, no resto, {formatCurrencyBRL(dailyPlan)} por dia útil. Conta só o que está cadastrado.
        </p>
      </div>
    </div>
  );
}
