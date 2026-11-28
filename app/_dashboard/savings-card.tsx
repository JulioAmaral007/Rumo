"use client";

import { useId } from "react";
import { CircleCheck, TriangleAlert } from "lucide-react";

import { Card, CardHeader } from "@/components/ui/card";
import { monthLabel, monthShortLabel } from "@/lib/month";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import * as chartService from "@/services/chart.service";
import * as incomeService from "@/services/income.service";
import type { CumulativeMonth, MonthBalance } from "@/types/income";
import type { MonthKey } from "@/types/month";

import { AxisTicks, GridLines, MonthAxis, OpenMonthButton, monthColumns, wholeCurrency } from "./chart-parts";
import { useScrub } from "./use-scrub";

interface SavingsCardProps {
  balances: MonthBalance[];
  selectedMonth: MonthKey;
  onSelectMonth: (month: MonthKey) => void;
  className?: string;
}

/** Área do acumulado: verde acima do zero, vermelha abaixo, com um ponto no mês apontado. */
function Area({ months, shownIndex }: { months: CumulativeMonth[]; shownIndex: number }) {
  const clipId = useId();
  const count = months.length;
  const values = months.map((item) => item.accumulated);
  const scale = chartService.getDivergingScale(Math.min(...values), Math.max(...values), 3);
  const toPercent = (value: number) => ((value - scale.min) / (scale.max - scale.min)) * 100;
  const zeroY = 100 - toPercent(0);
  const points = values.map((value, index) => [index + 0.5, 100 - toPercent(value)] as const);
  const line = points.map(([x, y], index) => `${index === 0 ? "M" : "L"}${x} ${y}`).join("");
  const area = `${line}L${count - 0.5} ${zeroY}L0.5 ${zeroY}Z`;
  const sides = [
    { key: "above", y: 0, height: zeroY, color: "var(--good)" },
    { key: "below", y: zeroY, height: 100 - zeroY, color: "var(--bad)" },
  ];

  return (
    <div className="flex min-h-32 flex-1">
      <AxisTicks ticks={scale.ticks} toPercent={toPercent} />
      <div className="relative min-w-0 flex-1">
        <GridLines ticks={scale.ticks} toPercent={toPercent} />
        <svg
          viewBox={`0 0 ${count} 100`}
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full overflow-visible"
          aria-hidden
        >
          {sides.map((side) => (
            <g key={side.key}>
              <clipPath id={`${clipId}-${side.key}`}>
                {/* A folga deixa a linha inteira quando ela corre rente à borda. */}
                <rect x="0" y={side.y - 2} width={count} height={side.height + (side.height > 0 ? 4 : 0)} />
              </clipPath>
              <g clipPath={`url(#${clipId}-${side.key})`}>
                <path d={area} fill={side.color} fillOpacity="0.16" />
                <path
                  d={line}
                  fill="none"
                  stroke={side.color}
                  strokeWidth="2"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                />
              </g>
            </g>
          ))}
        </svg>
        <span
          aria-hidden
          className={cn(
            "absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-surface",
            values[shownIndex] >= 0 ? "bg-good" : "bg-bad"
          )}
          style={{ left: `${((shownIndex + 0.5) / count) * 100}%`, top: `${points[shownIndex]?.[1] ?? 0}%` }}
        />
      </div>
    </div>
  );
}

/** Quanto sobra ou falta em cada mês, numa faixa própria (escala separada da do acumulado). */
function MonthlyBars({ months, shownIndex }: { months: CumulativeMonth[]; shownIndex: number }) {
  const values = months.map((item) => item.balance ?? 0);
  const high = Math.max(0, ...values);
  const low = Math.min(0, ...values);
  const span = high - low || 1;
  const zero = (-low / span) * 100;

  return (
    <div className="mt-2.5 flex">
      <div className="w-(--chart-gutter) flex-none" />
      <div className="min-w-0 flex-1">
        <p className="mb-1 text-[10.5px] text-muted">Em cada mês</p>
        <div className="relative grid h-11" style={monthColumns(months.length)} aria-hidden>
          <span className="absolute inset-x-0 h-px bg-ink/30" style={{ bottom: `${zero}%` }} />
          {values.map((value, index) => {
            const size = (Math.abs(value) / span) * 100;
            return (
              <span key={months[index].month} className="relative">
                <span
                  className={cn(
                    "absolute left-1/2 w-[64%] max-w-6 -translate-x-1/2",
                    value >= 0 ? "rounded-t-[3px] bg-good" : "rounded-b-[3px] bg-bad",
                    index !== shownIndex && "opacity-55"
                  )}
                  style={{ bottom: `${value >= 0 ? zero : zero - size}%`, height: `${size}%` }}
                />
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function SavingsChart({ balances, selectedMonth, onSelectMonth }: SavingsCardProps) {
  const months = chartService.getCumulative(balances);
  const count = months.length;
  const scrub = useScrub(count);
  // Em repouso, o painel mostra o fim do período: o total que dá para juntar.
  const shownIndex = scrub.index ?? count - 1;
  const shown = months[shownIndex];

  function open(month: MonthKey) {
    scrub.setIndex(null);
    onSelectMonth(month);
  }

  return (
    <div className="flex flex-1 flex-col [--chart-gutter:2.5rem]">
      <div className="rounded-md bg-sunken px-3 py-2">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[12px] text-muted">
            Até {monthShortLabel(shown.month)}, {shown.accumulated >= 0 ? "dá para juntar" : "vai faltar"}
          </p>
          <OpenMonthButton
            hidden={scrub.index === null || shown.month === selectedMonth}
            onClick={() => open(shown.month)}
          />
        </div>
        <p
          className={cn(
            "money text-[21px] font-bold leading-tight",
            shown.accumulated >= 0 ? "text-good" : "text-bad"
          )}
        >
          {formatCurrencyBRL(Math.abs(shown.accumulated))}
        </p>
        <p className="text-[11.5px] text-muted">
          {shown.balance === null
            ? "Sem renda informada neste mês"
            : `Só em ${monthShortLabel(shown.month)}: ${shown.balance >= 0 ? "sobram" : "faltam"} ${formatCurrencyBRL(Math.abs(shown.balance))}`}
        </p>
      </div>

      <div className="relative mt-3 flex flex-1 flex-col">
        <Area months={months} shownIndex={shownIndex} />
        <MonthlyBars months={months} shownIndex={shownIndex} />
        {/* Uma camada só cobre os dois desenhos, para o dedo ler o mesmo mês em ambos. */}
        <div
          className="absolute inset-y-0 right-0 left-(--chart-gutter) grid touch-pan-y select-none"
          style={monthColumns(count)}
          {...scrub.handlers}
        >
          {months.map((item, index) => (
            <button
              key={item.month}
              type="button"
              onClick={(event) => scrub.opensOnClick(event) && open(item.month)}
              onFocus={(event) => event.target.matches(":focus-visible") && scrub.setIndex(index)}
              aria-current={item.month === selectedMonth ? "date" : undefined}
              aria-label={`${monthLabel(item.month)}: acumulado ${formatCurrencyBRL(item.accumulated)}${item.balance === null ? "" : `; no mês ${formatCurrencyBRL(item.balance)}`}`}
              className={cn("h-full min-w-0 cursor-pointer", scrub.index === index && "bg-ink/[0.06]")}
            />
          ))}
        </div>
      </div>

      <MonthAxis months={months.map((item) => item.month)} selectedMonth={selectedMonth} />
    </div>
  );
}

/** A pergunta principal: a renda cobre o que vem pela frente, e quanto dá para juntar? */
export function SavingsCard(props: SavingsCardProps) {
  const { balances, className } = props;
  const { shortMonths, months, tightest } = incomeService.summarizeCoverage(balances);
  const covers = shortMonths.length === 0;
  const Icon = covers ? CircleCheck : TriangleAlert;

  return (
    <Card className={cn("flex flex-col", className)}>
      <CardHeader title="quanto dá pra juntar" />

      {!tightest ? (
        <div className="flex flex-1 items-center justify-center rounded-md border border-dashed border-ink/15 px-4 py-8 text-center">
          <p className="max-w-sm text-[12.5px] text-muted">
            No card do mês, informe quanto espera ganhar para ver quanto sobra nos próximos meses.
          </p>
        </div>
      ) : (
        <>
          <p className="mb-2.5 flex items-start gap-2">
            <Icon className={cn("mt-0.5 h-4 w-4 flex-none", covers ? "text-good" : "text-bad")} />
            <span className="text-[12px] text-muted">
              <span className="block text-[14px] font-semibold text-ink">
                {covers
                  ? `Cobre ${months === 1 ? "o mês" : `os ${months} meses`}`
                  : `Falta em ${shortMonths.length} de ${months} meses`}
              </span>
              Mês mais apertado: {monthShortLabel(tightest.month)},{" "}
              {(tightest.balance ?? 0) >= 0 ? "sobram" : "faltam"}{" "}
              {wholeCurrency.format(Math.abs(tightest.balance ?? 0))}. Conta só o que está cadastrado.
            </span>
          </p>
          <SavingsChart {...props} />
        </>
      )}
    </Card>
  );
}
