"use client";

import { useId } from "react";
import { Check, PiggyBank, TriangleAlert } from "lucide-react";

import { BigMoney } from "@/components/ui/big-money";
import { Card, CardHeader } from "@/components/ui/card";
import { monthLabel, monthShortLabel } from "@/lib/month";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import * as chartService from "@/services/chart.service";
import * as incomeService from "@/services/income.service";
import type { CumulativeMonth, MonthBalance } from "@/types/income";


import { AxisTicks, GridLines, MonthAxis, monthColumns, wholeCurrency } from "./chart-parts";
import { useScrub } from "./use-scrub";

interface SavingsCardProps {
  /** Do mês escolhido no topo em diante. */
  balances: MonthBalance[];
  className?: string;
}

/** Área do acumulado: verde acima do zero, vermelha abaixo, com um ponto no mês apontado. */
function Area({ months, shownIndex }: { months: CumulativeMonth[]; shownIndex: number }) {
  const clipId = useId();
  const count = months.length;
  const values = months.map((item) => item.accumulated);
  const scale = chartService.getDivergingScale(Math.min(...values), Math.max(...values), 5);
  const toPercent = (value: number) => ((value - scale.min) / (scale.max - scale.min)) * 100;
  const zeroY = 100 - toPercent(0);
  const points = values.map((value, index) => [index + 0.5, 100 - toPercent(value)] as const);
  const line = points.map(([x, y], index) => `${index === 0 ? "M" : "L"}${x} ${y}`).join("");
  const area = `${line}L${count - 0.5} ${zeroY}L0.5 ${zeroY}Z`;
  // Os recortes se encontram exatamente no zero. A folga, que deixa a linha inteira quando ela corre rente à
  // borda, fica só do lado de fora; sem nada de um lado, o outro também a ganha junto ao zero.
  const slack = 2;
  const aboveEnd = zeroY < 100 ? zeroY : 100 + slack;
  const belowStart = zeroY > 0 ? zeroY : -slack;
  const sides = [
    { key: "above", from: -slack, to: aboveEnd, fill: "var(--lime)", opacity: "0.55", stroke: "var(--surplus)" },
    { key: "below", from: belowStart, to: 100 + slack, fill: "var(--bad)", opacity: "0.22", stroke: "var(--bad)" },
  ].filter((side) => (side.key === "above" ? zeroY > 0 : zeroY < 100));

  return (
    <div className="flex min-h-40 flex-1">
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
                <rect x="0" y={side.from} width={count} height={side.to - side.from} />
              </clipPath>
              <g clipPath={`url(#${clipId}-${side.key})`}>
                <path d={area} fill={side.fill} fillOpacity={side.opacity} />
                <path
                  d={line}
                  fill="none"
                  stroke={side.stroke}
                  strokeWidth="2.5"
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
            "absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-surface",
            values[shownIndex] >= 0 ? "bg-surplus" : "bg-bad"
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
    <div className="mt-4 flex">
      <div className="w-(--chart-gutter) flex-none" />
      <div className="min-w-0 flex-1">
        <p className="mb-2 text-[12px] text-faint">Em cada mês</p>
        <div className="relative grid h-[52px]" style={monthColumns(months.length)} aria-hidden>
          <span className="absolute inset-x-0 h-px bg-ink/30" style={{ bottom: `${zero}%` }} />
          {values.map((value, index) => {
            const size = (Math.abs(value) / span) * 100;
            return (
              <span key={months[index].month} className="relative">
                <span
                  className={cn(
                    "absolute left-1/2 w-[76%] max-w-6 -translate-x-1/2",
                    value >= 0 ? "rounded-t-[5px] rounded-b-[2px]" : "rounded-t-[2px] rounded-b-[5px]",
                    // O mês apontado fica no verde mais forte; os outros, em verde-limão.
                    "motion-size",
                    value >= 0
                      ? index === shownIndex
                        ? "bg-surplus"
                        : "bg-lime"
                      : cn("bg-bad", index !== shownIndex && "opacity-55")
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

function SavingsChart({ balances }: SavingsCardProps) {
  const months = chartService.getCumulative(balances);
  const count = months.length;
  const scrub = useScrub(count);
  // Em repouso, o painel mostra o fim do período: o total que dá para juntar.
  const shownIndex = scrub.index ?? count - 1;
  const shown = months[shownIndex];

  return (
    <div className="flex flex-1 flex-col [--chart-gutter:2.75rem]">
      <div className="rounded-[20px] bg-sunken px-[18px] py-4">
        <p className="text-[13px] text-muted">
          Até {monthShortLabel(shown.month)}, {shown.accumulated >= 0 ? "dá para juntar" : "vai faltar"}
        </p>
        <p
          className={cn(
            "display mt-0.5 text-[clamp(32px,3.4vw,40px)] leading-tight",
            shown.accumulated >= 0 ? "text-ink" : "text-bad"
          )}
        >
          <BigMoney value={Math.abs(shown.accumulated)} instant />
        </p>
        <p className="mt-0.5 text-[13px] text-muted">
          {shown.balance === null
            ? "Sem renda informada neste mês"
            : `Só em ${monthShortLabel(shown.month)}: ${shown.balance >= 0 ? "sobram" : "faltam"} ${formatCurrencyBRL(Math.abs(shown.balance))}`}
        </p>
      </div>

      <div className="relative mt-6 flex flex-1 flex-col">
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
              onFocus={(event) => event.target.matches(":focus-visible") && scrub.setIndex(index)}
              aria-current={index === 0 ? "date" : undefined}
              aria-label={`${monthLabel(item.month)}: acumulado ${formatCurrencyBRL(item.accumulated)}${item.balance === null ? "" : `; no mês ${formatCurrencyBRL(item.balance)}`}`}
              className={cn("h-full min-w-0", scrub.index === index && "bg-ink/[0.06]")}
            />
          ))}
        </div>
      </div>

      <MonthAxis months={months.map((item) => item.month)} selectedMonth={months[0]?.month} />
    </div>
  );
}

/** A pergunta principal: a renda cobre o que vem pela frente, e quanto dá para juntar? */
export function SavingsCard(props: SavingsCardProps) {
  const { balances, className } = props;
  const { shortMonths, months, tightest } = incomeService.summarizeCoverage(balances);
  const covers = shortMonths.length === 0;
  const Icon = covers ? Check : TriangleAlert;

  return (
    <Card className={cn("flex flex-col", className)}>
      <CardHeader icon={PiggyBank} title="Quanto dá pra juntar" />

      {!tightest ? (
        <div className="flex flex-1 items-center justify-center rounded-[20px] border border-dashed border-ink/20 px-4 py-10 text-center">
          <p className="max-w-sm text-[13px] text-muted">
            Nenhum salário lançado nos meses deste período.
          </p>
        </div>
      ) : (
        <>
          <p className="mb-4 flex items-start gap-3">
            <span
              className={cn(
                "flex h-[26px] w-[26px] flex-none items-center justify-center rounded-full",
                covers ? "bg-lime text-on-lime" : "bg-bad text-on-ink"
              )}
              aria-hidden
            >
              <Icon className="h-3.5 w-3.5" strokeWidth={2.6} />
            </span>
            <span className="text-[13px] text-muted">
              <span className="mb-0.5 block text-[15px] font-semibold text-ink">
                {covers
                  ? `Cobre ${months === 1 ? "o mês" : `os ${months} meses`}`
                  : `Falta em ${shortMonths.length} de ${months} meses`}
              </span>
              Mês mais apertado: {monthShortLabel(tightest.month)},{" "}
              {(tightest.balance ?? 0) >= 0 ? "sobram" : "faltam"}{" "}
              {wholeCurrency.format(Math.abs(tightest.balance ?? 0))}. Conta só o que está cadastrado.
            </span>
          </p>
          <SavingsChart key={balances[0]?.month} {...props} />
        </>
      )}
    </Card>
  );
}
