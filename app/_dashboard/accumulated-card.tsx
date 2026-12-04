"use client";

import { CircleCheck, TrendingUp } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { BigMoney } from "@/components/ui/big-money";
import { Card, CardHeader } from "@/components/ui/card";
import { dayLabel, dayMonthLabel, monthName } from "@/lib/month";
import { cn, formatCurrencyBRL, round2 } from "@/lib/utils";
import * as chartService from "@/services/chart.service";
import * as incomeService from "@/services/income.service";
import type { MonthSummary } from "@/types/expense";
import type { CycleEarnings, EarningsGoal } from "@/types/income";
import type { MonthKey } from "@/types/month";

import { AxisTicks, GridLines, monthColumns, wholeCurrency } from "./chart-parts";
import { useScrub } from "./use-scrub";

interface AccumulatedCardProps {
  earnings: CycleEarnings;
  /** Os gastos do mês que este salário paga. */
  summary: MonthSummary;
  /** Quanto vale um dia normal de trabalho. */
  dailyPlan: number;
  /** "YYYY-MM-DD" de hoje. */
  today: string;
  selectedDate: string;
  onSelectDate: (date: string) => void;
  className?: string;
}

/** As faixas das contas, de baixo para cima: é o que o salário cobre primeiro. */
function coverageBands(summary: MonthSummary) {
  const bands = [
    {
      key: "fixed",
      label: "Cobrindo fixos",
      amount: summary.fixedTotal,
      className: "bg-accent/25",
      edge: "bg-accent",
    },
    {
      key: "installments",
      label: "Cobrindo parcelas",
      amount: summary.installmentTotal,
      className: "bg-parcel/12",
      edge: "bg-parcel",
    },
    {
      key: "singles",
      label: "Cobrindo avulsos",
      amount: summary.singleTotal,
      className: "bg-single/22",
      edge: "bg-single",
    },
  ].filter((band) => band.amount > 0);

  return bands.map((band, index) => ({
    ...band,
    start: bands.slice(0, index).reduce((sum, item) => sum + item.amount, 0),
  }));
}

/** O contorno e o preenchimento de uma série acumulada, em coordenadas de coluna (x) e porcentagem (y). */
function seriesPaths(values: number[], end: number, toY: (value: number) => number) {
  if (values.length === 0) return null;
  const points = values.map((value, index) => `L${index + 0.5} ${toY(value)}`).join("");
  const line = `M0 ${toY(values[0])}${points}L${end} ${toY(values[values.length - 1])}`;
  return { line, area: `${line}L${end} 100L0 100Z` };
}

/**
 * O salário subindo dia a dia em duas áreas, o ganho e o previsto, sobre as faixas das contas: dá para ver
 * o que ele já paga a cada altura.
 */
function AccumulatedChart(props: AccumulatedCardProps) {
  const { earnings, summary, today, selectedDate, onSelectDate } = props;
  const { days, total, forecast, end } = earnings;
  const count = days.length;
  const scale = chartService.getAxisScale(Math.max(total, forecast, summary.total));
  const toPercent = (value: number) => (value / scale.max) * 100;
  const toY = (value: number) => 100 - toPercent(value);
  // Ciclo em andamento: a área do que foi ganho para hoje (-1 se ele ainda não começou).
  const lastIndex = end < today ? count - 1 : days.findLastIndex((day) => day.date <= today);

  const earned = seriesPaths(
    days.slice(0, lastIndex + 1).map((day) => day.accumulated),
    lastIndex === count - 1 ? count : lastIndex + 0.5,
    toY
  );
  const projected = seriesPaths(
    days.map((day) => day.projected),
    count,
    toY
  );

  const scrub = useScrub(count);
  const selectedIndex = days.findIndex((day) => day.date === selectedDate);
  // O painel mostra o dia sob o dedo; em repouso, o dia escolhido.
  const shownIndex = Math.max(0, Math.min(scrub.index ?? selectedIndex, count - 1));
  const shownDay = days[shownIndex];
  const isAhead = shownIndex > lastIndex;
  const shownValue = shownDay ? (isAhead ? shownDay.projected : shownDay.accumulated) : 0;

  return (
    <div className="flex flex-1 flex-col [--chart-gutter:2.75rem]">
      {shownDay && (
        <p className="mt-3.5 flex flex-wrap items-baseline gap-x-3 gap-y-0.5 rounded-2xl bg-sunken px-4 py-3 text-[13px] text-muted">
          <span>{dayLabel(shownDay.date)}</span>
          <span className="money text-[16px] font-semibold text-ink">{formatCurrencyBRL(shownValue)}</span>
          <span className="ml-auto">
            {isAhead
              ? "previsto até este dia"
              : shownDay.amount === null
                ? "sem lançamento"
                : shownDay.amount === 0
                  ? "não trabalhou"
                  : `+ ${formatCurrencyBRL(shownDay.amount)} no dia`}
          </span>
        </p>
      )}

      {/* A altura mínima vale no celular e no tablet; ao lado do calendário o desenho estica. */}
      <div className="flex min-h-[19rem] flex-1 pt-6">
        <AxisTicks ticks={scale.ticks} toPercent={toPercent} />

        <div className="relative min-w-0 flex-1">
          <GridLines ticks={scale.ticks} toPercent={toPercent} />

          {coverageBands(summary).map((band) => (
            <span
              key={band.key}
              aria-hidden
              // A borda de cima da cor do card separa uma faixa da outra.
              className={cn("absolute inset-x-0 border-t-2 border-surface motion-size", band.className)}
              style={{ bottom: `${toPercent(band.start)}%`, height: `${toPercent(band.amount)}%` }}
            />
          ))}

          <svg
            viewBox={`0 0 ${count} 100`}
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
            aria-hidden
          >
            {projected && (
              <>
                <path d={projected.area} className="fill-faint/6" />
                <path
                  d={projected.line}
                  fill="none"
                  stroke="var(--faint)"
                  strokeWidth="2"
                  strokeDasharray="6 5"
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
              </>
            )}
            {earned && (
              <>
                <path d={earned.area} className="fill-lime/70" />
                <path
                  d={earned.line}
                  fill="none"
                  stroke="var(--surplus)"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
              </>
            )}
          </svg>

          {/* A borda de cada faixa, na cor cheia e por cima das áreas: diz qual é qual junto ao eixo. */}
          {coverageBands(summary).map((band) => (
            <span
              key={band.key}
              aria-hidden
              className={cn("pointer-events-none absolute left-0 w-1 border-t-2 border-surface motion-size", band.edge)}
              style={{ bottom: `${toPercent(band.start)}%`, height: `${toPercent(band.amount)}%` }}
            />
          ))}

          {/* A meta: quando o salário alcança esta linha, o mês está pago. */}
          {summary.total > 0 && (
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-0 h-0.5 translate-y-1/2 bg-ink motion-size"
              style={{ bottom: `${toPercent(summary.total)}%` }}
            >
              <span className="absolute right-1 bottom-1.5 whitespace-nowrap rounded-md bg-surface/85 px-1.5 py-0.5 text-[11.5px] font-semibold text-ink">
                gastos de {monthName(summary.month)} · {wholeCurrency.format(summary.total)}
              </span>
            </div>
          )}

          <div className="absolute inset-0 grid touch-pan-y select-none" style={monthColumns(count)} {...scrub.handlers}>
            {days.map((day, index) => {
              const visible = index <= lastIndex;
              const isSelected = day.date === selectedDate;

              return (
                <button
                  key={day.date}
                  type="button"
                  disabled={!visible}
                  onClick={() => onSelectDate(day.date)}
                  onFocus={(event) => event.target.matches(":focus-visible") && scrub.setIndex(index)}
                  onBlur={() => scrub.setIndex(null)}
                  aria-pressed={isSelected}
                  aria-label={
                    visible
                      ? `${dayLabel(day.date)}: ${formatCurrencyBRL(day.accumulated)} acumulados`
                      : `${dayLabel(day.date)}: previsto ${formatCurrencyBRL(day.projected)}`
                  }
                  className={cn("relative h-full min-w-0", visible && "cursor-pointer")}
                >
                  {(isSelected || index === shownIndex) && (
                    <span
                      className={cn(
                        "absolute inset-y-0 left-1/2 -translate-x-1/2",
                        isSelected ? "w-0.5 bg-ink" : "w-px bg-faint"
                      )}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {shownDay && (
            <span
              aria-hidden
              className={cn(
                "pointer-events-none absolute h-2.5 w-2.5 -translate-x-1/2 translate-y-1/2 rounded-full ring-2 ring-surface",
                isAhead ? "bg-faint" : "bg-surplus"
              )}
              style={{ left: `${((shownIndex + 0.5) / count) * 100}%`, bottom: `${toPercent(shownValue)}%` }}
            />
          )}
        </div>
      </div>

      <div className="mt-2 flex" aria-hidden>
        <div className="w-(--chart-gutter) flex-none" />
        <div className="grid min-w-0 flex-1" style={monthColumns(count)}>
          {days.map((day, index) => (
            <span
              key={day.date}
              className={cn(
                "flex justify-center whitespace-nowrap text-[11px] sm:text-[12px]",
                day.date === selectedDate ? "font-bold text-ink" : "text-faint"
              )}
            >
              {index === 0 || day.day === 1 || (day.day % 5 === 0 && day.day !== 30) ? day.day : ""}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/** A frase que responde "já paguei o mês?". */
function GoalMessage({ month, goal, isCurrent }: { month: MonthKey; goal: EarningsGoal; isCurrent: boolean }) {
  if (goal.coveredOn) {
    return (
      <p className="flex items-start gap-2 text-[14px] font-medium text-ink">
        <CircleCheck className="mt-0.5 h-4 w-4 flex-none text-good" />
        Gastos de {monthName(month)} cobertos em {dayMonthLabel(goal.coveredOn)}. O que entra depois é sobra.
      </p>
    );
  }

  if (goal.remaining === 0) return null;

  return (
    <p className="text-[14px] text-ink">
      Só com o que foi lançado, {isCurrent ? "faltam" : "faltaram"}{" "}
      <span className="money font-semibold">{formatCurrencyBRL(goal.remaining)}</span> para cobrir os gastos de{" "}
      {monthName(month)}
      {isCurrent && goal.daysNeeded !== null && (
        <>
          {" "}
          ·{" "}
          <span className="font-semibold">
            cerca de {goal.daysNeeded} {goal.daysNeeded === 1 ? "dia" : "dias"} de trabalho
          </span>{" "}
          na sua média
        </>
      )}
      .
    </p>
  );
}

/** O que o previsto diz sobre os gastos do mês, enquanto o ganho lançado ainda não os alcançou. */
function ForecastVerdict({ month, forecast, expenses }: { month: MonthKey; forecast: number; expenses: number }) {
  const result = round2(forecast - expenses);
  const name = monthName(month);
  return (
    <p className="text-[14px] text-ink">
      Pelo previsto, {result >= 0 ? `cobre os gastos de ${name} e sobra ` : `não cobre os gastos de ${name}: falta `}
      <span className={cn("money font-semibold", result >= 0 ? "text-good" : "text-bad")}>
        {formatCurrencyBRL(Math.abs(result))}
      </span>
      .
    </p>
  );
}

/** Quantos dias o previsto ainda está supondo e, no ciclo em andamento, quantos deles já passaram. */
function describeOpenDays(open: number, past: number): string {
  const counted = open === 1 ? "1 dia útil sem lançamento conta" : `${open} dias úteis sem lançamento contam`;
  const passed = past > 0 && past < open ? ` (${past} já ${past === 1 ? "passou" : "passaram"})` : "";
  return `${counted} no previsto${passed}.`;
}

function LegendKey({ keyClassName, label }: { keyClassName: string; label: string }) {
  return (
    <li className="flex items-center gap-2">
      <span className={cn("flex-none", keyClassName)} aria-hidden /> {label}
    </li>
  );
}

/** O salário previsto do ciclo e o ganho aumentando dia a dia, contra os gastos do mês. */
export function AccumulatedCard(props: AccumulatedCardProps) {
  const { earnings, summary, dailyPlan, today, className } = props;
  const { month, start, end, total, forecast, plan, openDays, pendingDays, isUnknown } = earnings;
  const isInProgress = start <= today && today <= end;
  const goal = incomeService.getEarningsGoal(earnings, summary.total);
  // Quanto o que foi lançado puxou o previsto para cima ou para baixo.
  const change = round2(forecast - plan);
  const aside = `${monthName(month)} · quanto já cobriu das contas`;

  if (isUnknown) {
    return (
      <Card className={cn("flex flex-col", className)}>
        <CardHeader icon={TrendingUp} title="Salário" aside={aside} />
        <div className="flex flex-1 items-center justify-center rounded-[20px] border border-dashed border-ink/20 px-4 py-10 text-center">
          <p className="max-w-sm text-[13px] text-muted">
            <span className="mb-1 block text-[15px] font-semibold text-ink">Sem salário lançado</span>
            Lance um dia de {monthName(month)} no calendário para ver o acumulado.
          </p>
        </div>
      </Card>
    );
  }

  return (
    <Card className={cn("flex flex-col", className)}>
      <CardHeader icon={TrendingUp} title="Salário" aside={aside} />

      <p className="text-[13px] text-muted">Salário previsto</p>
      <div className="mt-0.5 flex flex-wrap items-center gap-x-3.5 gap-y-2">
        <p className="display text-[clamp(36px,4.6vw,54px)] leading-none text-ink">
          <BigMoney value={forecast} />
        </p>
        {change !== 0 && (
          <Badge tone={change > 0 ? "good" : "bad"}>
            {change > 0 ? "+" : "−"}
            {formatCurrencyBRL(Math.abs(change))} que o plano
          </Badge>
        )}
      </div>
      <p className="mt-3 max-w-[62ch] text-[13px] text-muted">
        Plano: {formatCurrencyBRL(plan)}, com {formatCurrencyBRL(dailyPlan)} por dia útil.
        {openDays > 0 && ` ${describeOpenDays(openDays, pendingDays)}`}
      </p>

      <div className="mt-3 flex flex-col gap-1">
        {summary.total > 0 && !goal.coveredOn && (
          <ForecastVerdict month={month} forecast={forecast} expenses={summary.total} />
        )}
        {total > 0 && <GoalMessage month={month} goal={goal} isCurrent={isInProgress} />}
      </div>

      <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-[12.5px] text-muted">
        <LegendKey keyClassName="h-[3px] w-3 rounded-sm bg-surplus" label="Já ganho" />
        <LegendKey keyClassName="w-4 border-t-2 border-dashed border-faint" label="Previsto" />
        {coverageBands(summary).map((band) => (
          <LegendKey key={band.key} keyClassName={cn("h-3 w-3 rounded-[3px]", band.edge)} label={band.label} />
        ))}
      </ul>
      <AccumulatedChart {...props} />
    </Card>
  );
}
