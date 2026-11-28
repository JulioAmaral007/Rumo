"use client";

import { CircleCheck, Flag } from "lucide-react";

import { Badge } from "@/components/ui/badge";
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

/** Parte do acumulado até o dia que cobre fixos, depois parcelas, depois avulsos, e o que sobra. */
function splitCoverage(accumulated: number, summary: MonthSummary) {
  const fixed = Math.min(accumulated, summary.fixedTotal);
  const installments = Math.min(Math.max(accumulated - summary.fixedTotal, 0), summary.installmentTotal);
  const beforeSingles = summary.fixedTotal + summary.installmentTotal;
  const singles = Math.min(Math.max(accumulated - beforeSingles, 0), summary.singleTotal);
  return { fixed, installments, singles, surplus: Math.max(accumulated - summary.total, 0) };
}

const SEGMENTS = [
  { key: "fixed", label: "Cobrindo fixos", className: "bg-accent" },
  { key: "installments", label: "Cobrindo parcelas", className: "bg-parcel" },
  { key: "singles", label: "Cobrindo avulsos", className: "bg-single" },
  { key: "surplus", label: "Sobra", className: "bg-good" },
] as const;

/**
 * Uma coluna por dia do ciclo: o salário subindo, e o que ele já paga a cada altura. Os dias que
 * ainda vão chegar aparecem em cinza, subindo até o salário previsto.
 */
function AccumulatedChart(props: AccumulatedCardProps) {
  const { earnings, summary, today, selectedDate, onSelectDate } = props;
  const { days, total, forecast, end } = earnings;
  const count = days.length;
  const scale = chartService.getAxisScale(Math.max(total, forecast, summary.total));
  const toPercent = (value: number) => (value / scale.max) * 100;
  // Ciclo em andamento: as colunas do que foi ganho param hoje (-1 se ele ainda não começou).
  const lastIndex = end < today ? count - 1 : days.findLastIndex((day) => day.date <= today);

  const scrub = useScrub(count);
  const selectedIndex = days.findIndex((day) => day.date === selectedDate);
  // O painel mostra o dia sob o dedo; em repouso, o dia escolhido.
  const shownIndex = Math.max(0, Math.min(scrub.index ?? selectedIndex, count - 1));
  const shownDay = days[shownIndex];
  const isAhead = shownIndex > lastIndex;

  return (
    <div className="flex min-h-52 flex-1 flex-col [--chart-gutter:2.25rem]">
      {shownDay && (
        <p className="mt-2.5 flex flex-wrap items-baseline gap-x-2 rounded-md bg-sunken px-3 py-1.5 text-[11.5px] text-muted">
          <span>{dayLabel(shownDay.date)}</span>
          <span className="money text-[14px] font-bold text-ink">
            {formatCurrencyBRL(isAhead ? shownDay.projected : shownDay.accumulated)}
          </span>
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

      <div className="flex flex-1 pt-5">
        <AxisTicks ticks={scale.ticks} toPercent={toPercent} />

        <div className="relative min-w-0 flex-1">
          <GridLines ticks={scale.ticks} toPercent={toPercent} />

          <div className="absolute inset-0 grid touch-pan-y select-none" style={monthColumns(count)} {...scrub.handlers}>
            {days.map((day, index) => {
              const visible = index <= lastIndex;
              const parts = splitCoverage(day.accumulated, summary);

              return (
                <button
                  key={day.date}
                  type="button"
                  disabled={!visible}
                  onClick={() => onSelectDate(day.date)}
                  onFocus={(event) => event.target.matches(":focus-visible") && scrub.setIndex(index)}
                  onBlur={() => scrub.setIndex(null)}
                  aria-pressed={day.date === selectedDate}
                  aria-label={
                    visible
                      ? `${dayLabel(day.date)}: ${formatCurrencyBRL(day.accumulated)} acumulados`
                      : `${dayLabel(day.date)}: previsto ${formatCurrencyBRL(day.projected)}`
                  }
                  className={cn(
                    "relative flex h-full min-w-0 items-end justify-center px-px",
                    visible && "cursor-pointer",
                    day.date === shownDay?.date && "bg-ink/[0.07]"
                  )}
                >
                  {!visible && day.projected > 0 && (
                    <span
                      className="w-full max-w-6 rounded-t-[3px] bg-ink/12"
                      style={{ height: `${toPercent(day.projected)}%` }}
                    />
                  )}
                  {visible && day.accumulated > 0 && (
                    <span
                      className="flex w-full max-w-6 flex-col-reverse gap-0.5 overflow-hidden rounded-t-[3px] transition-[height] duration-500"
                      style={{ height: `${toPercent(day.accumulated)}%` }}
                    >
                      {SEGMENTS.map(
                        (segment) =>
                          parts[segment.key] > 0 && (
                            <span
                              key={segment.key}
                              className={cn("min-h-0 basis-0", segment.className)}
                              style={{ flexGrow: parts[segment.key] }}
                            />
                          )
                      )}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* A meta: quando as colunas alcançam esta linha, o mês está pago. */}
          {summary.total > 0 && (
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-0 h-0.5 translate-y-1/2 bg-ink"
              style={{ bottom: `${toPercent(summary.total)}%` }}
            >
              <span className="absolute bottom-1 left-1 flex items-center gap-1 whitespace-nowrap rounded-[4px] bg-surface/90 px-1.5 py-0.5 text-[10.5px] font-semibold text-ink">
                <Flag className="h-3 w-3" /> gastos de {monthName(summary.month)} · {wholeCurrency.format(summary.total)}
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="mt-1.5 flex" aria-hidden>
        <div className="w-(--chart-gutter) flex-none" />
        <div className="grid min-w-0 flex-1" style={monthColumns(count)}>
          {days.map((day, index) => (
            <span
              key={day.date}
              className={cn(
                "flex justify-center whitespace-nowrap text-[10px]",
                day.date === selectedDate ? "font-bold text-ink" : "text-muted"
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
      <p className="flex items-start gap-1.5 text-[12.5px] font-semibold text-ink">
        <CircleCheck className="mt-0.5 h-3.5 w-3.5 flex-none text-good" />
        Gastos de {monthName(month)} cobertos em {dayMonthLabel(goal.coveredOn)}. O que entra depois é sobra.
      </p>
    );
  }

  if (goal.remaining === 0) return null;

  return (
    <p className="text-[12.5px] text-muted">
      {isCurrent ? "Faltam" : "Faltaram"}{" "}
      <span className="money font-bold text-ink">{formatCurrencyBRL(goal.remaining)}</span> para cobrir os gastos de{" "}
      {monthName(month)}
      {isCurrent && goal.daysNeeded !== null && (
        <>
          {" "}
          ·{" "}
          <span className="font-semibold text-ink">
            cerca de {goal.daysNeeded} {goal.daysNeeded === 1 ? "dia" : "dias"} de trabalho
          </span>{" "}
          na sua média
        </>
      )}
      .
    </p>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="truncate text-[11px] text-muted">{label}</dt>
      <dd className="money text-[14px] font-bold text-ink">{value}</dd>
    </div>
  );
}

/** O que o previsto diz sobre os gastos do mês, enquanto o ganho lançado ainda não os alcançou. */
function ForecastVerdict({ month, forecast, expenses }: { month: MonthKey; forecast: number; expenses: number }) {
  const result = round2(forecast - expenses);
  const name = monthName(month);
  return (
    <p className="text-[12.5px] text-muted">
      Pelo previsto, {result >= 0 ? `cobre os gastos de ${name} e sobra ` : `não cobre os gastos de ${name}: falta `}
      <span className={cn("money font-bold", result >= 0 ? "text-good" : "text-bad")}>
        {formatCurrencyBRL(Math.abs(result))}
      </span>
      .
    </p>
  );
}

/** O salário previsto do ciclo e o ganho aumentando dia a dia, contra os gastos do mês. */
export function AccumulatedCard(props: AccumulatedCardProps) {
  const { earnings, summary, dailyPlan, today, className } = props;
  const { month, start, end, total, workedDays, average, forecast, plan, pendingDays, isUnknown } = earnings;
  const isInProgress = start <= today && today <= end;
  const goal = incomeService.getEarningsGoal(earnings, summary.total);
  // Quanto o que foi lançado puxou o previsto para cima ou para baixo.
  const change = round2(forecast - plan);

  if (isUnknown) {
    return (
      <Card className={cn("flex flex-col", className)}>
        <CardHeader title={`salário de ${monthName(month)}`} />
        <div className="flex flex-1 items-center justify-center rounded-md border border-dashed border-ink/15 px-4 py-8 text-center">
          <p className="max-w-sm text-[12.5px] text-muted">
            <span className="block text-[14px] font-semibold text-ink">Sem salário lançado</span>
            Lance um dia de {monthName(month)} no calendário para ver o acumulado.
          </p>
        </div>
      </Card>
    );
  }

  return (
    <Card className={cn("flex flex-col", className)}>
      <CardHeader title={`salário de ${monthName(month)}`} />

      <div className="flex flex-wrap items-end justify-between gap-x-5 gap-y-2">
        <div>
          <p className="text-[11.5px] text-muted">Salário previsto</p>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <p className="money text-[26px] font-bold leading-none text-ink [font-variant-numeric:proportional-nums]">
              {formatCurrencyBRL(forecast)}
            </p>
            {change !== 0 && (
              <Badge tone={change > 0 ? "good" : "bad"}>
                {change > 0 ? "+" : "−"}
                {formatCurrencyBRL(Math.abs(change))} que o plano
              </Badge>
            )}
          </div>
        </div>
        <dl className="flex flex-wrap gap-x-5 gap-y-1">
          <Stat label="Já ganho" value={formatCurrencyBRL(total)} />
          <Stat label="Dias" value={String(workedDays)} />
          <Stat label="Média por dia" value={workedDays > 0 ? formatCurrencyBRL(average) : "—"} />
        </dl>
      </div>
      <p className="mt-1 text-[11.5px] text-muted">
        Plano: {formatCurrencyBRL(plan)}, com {formatCurrencyBRL(dailyPlan)} por dia útil.
        {pendingDays > 0 &&
          ` ${pendingDays} ${pendingDays === 1 ? "dia útil sem lançamento ainda conta" : "dias úteis sem lançamento ainda contam"} no previsto.`}
      </p>

      <div className="mt-2 flex flex-col gap-1">
        {summary.total > 0 && !goal.coveredOn && (
          <ForecastVerdict month={month} forecast={forecast} expenses={summary.total} />
        )}
        {total > 0 && <GoalMessage month={month} goal={goal} isCurrent={isInProgress} />}
      </div>

      <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11.5px] text-muted">
        {SEGMENTS.filter((segment) => segment.key !== "singles" || props.summary.singleTotal > 0).map((segment) => (
          <li key={segment.key} className="flex items-center gap-1.5">
            <span className={cn("h-2 w-2 rounded-[2px]", segment.className)} /> {segment.label}
          </li>
        ))}
        <li className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-[2px] bg-ink/12" /> Previsto
        </li>
      </ul>
      <AccumulatedChart {...props} />
    </Card>
  );
}
