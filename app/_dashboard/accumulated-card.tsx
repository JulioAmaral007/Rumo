"use client";

import { useMemo } from "react";
import { CircleCheck, TrendingUp, TriangleAlert } from "lucide-react";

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
import { useWorkTimer } from "./use-work-timer";
import * as workTimerService from "@/services/work-timer.service";

interface AccumulatedCardProps {
  earnings: CycleEarnings;
  /** Os gastos do mês que este salário paga. */
  summary: MonthSummary;
  /** Quanto vale um dia normal de trabalho. */
  dailyPlan: number;
  /** Quanto rende uma hora: o cronômetro de "Lançar hoje" é contado com ela. */
  hourlyRate: number;
  /** "YYYY-MM-DD" de hoje. */
  today: string;
  selectedDate: string;
  onSelectDate: (date: string) => void;
  /** Abre o formulário de um dia que ficou sem lançamento. */
  onLogDay: (date: string) => void;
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
  const { elapsedMs } = useWorkTimer(props.today);
  const live = workTimerService.getElapsedValue(elapsedMs, props.hourlyRate);
  const earnings = useMemo(() => withLiveTime(props.earnings, props.today, live), [props.earnings, props.today, live]);
  return <ChartView {...props} earnings={earnings} />;
}

/**
 * O ciclo com o tempo do cronômetro somado ao dia de hoje: o ganho e o previsto sobem a partir dele, como o número
 * grande e a casa do calendário. Só mexe no ciclo que contém hoje; nada é gravado.
 */
function withLiveTime(earnings: CycleEarnings, today: string, live: number): CycleEarnings {
  const todayIndex = earnings.days.findIndex((day) => day.date === today);
  if (live <= 0 || todayIndex < 0) return earnings;
  const todayDay = earnings.days[todayIndex];
  // Num dia sem lançamento o previsto já contava o plano dele: o que o relógio rende o substitui.
  const projectedDelta = todayDay.amount === null ? live - todayDay.planned : live;
  return {
    ...earnings,
    total: earnings.total + live,
    forecast: earnings.forecast + projectedDelta,
    days: earnings.days.map((day, index) =>
      index < todayIndex
        ? day
        : {
            ...day,
            accumulated: day.accumulated + live,
            projected: day.projected + projectedDelta,
            ...(index === todayIndex ? { amount: (day.amount ?? 0) + live } : {}),
          }
    ),
  };
}

function ChartView(props: AccumulatedCardProps) {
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

function LegendKey({ keyClassName, label }: { keyClassName: string; label: string }) {
  return (
    <li className="flex items-center gap-2">
      <span className={cn("flex-none", keyClassName)} aria-hidden /> {label}
    </li>
  );
}

interface TileProps {
  label: string;
  value: string;
  detail: string;
  /** Cor do valor; a falta usa `bad`, sempre com o rótulo dizendo a direção. */
  tone?: string;
  children?: React.ReactNode;
}

/** Um número do ciclo: o rótulo, o valor e o que o explica. */
function Tile({ label, value, detail, tone = "text-ink", children }: TileProps) {
  return (
    <div className="flex min-w-0 flex-col gap-1 bg-surface px-4 py-3.5">
      <dt className="text-[13px] text-muted">{label}</dt>
      <dd className={cn("display text-[20px] leading-tight", tone)}>{value}</dd>
      <dd className="text-[12px] text-muted">{detail}</dd>
      {children}
    </div>
  );
}

/**
 * O salário do ciclo: o previsto, os quatro números que o formam (ganho, média, o que falta lançar e o plano) e a
 * resposta a "já paguei o mês?", ao lado do ganho subindo dia a dia contra os gastos.
 */
export function AccumulatedCard(props: AccumulatedCardProps) {
  const { earnings, summary, dailyPlan, today, onLogDay, className } = props;
  const { month, days, start, end, total, forecast, plan, average, workedDays, openDays, pendingDays, isUnknown } = earnings;
  const isInProgress = start <= today && today <= end;
  const goal = incomeService.getEarningsGoal(earnings, summary.total);
  // Quanto o que foi lançado puxou o previsto para cima ou para baixo.
  const change = round2(forecast - plan);
  const toLog = round2(Math.max(forecast - total, 0));
  // A sobra do mês (o que ficava no card de abertura): o salário previsto menos os gastos.
  const leftover = round2(forecast - summary.total);
  const covers = leftover >= 0;
  const workDays = days.filter((day) => day.planned > 0).length;
  // O dia mais antigo que já passou sem lançamento: é por ele que se começa.
  const firstPending =
    pendingDays > 0 ? days.find((day) => day.amount === null && day.planned > 0 && day.date < today) : undefined;
  const showVerdict = summary.total > 0 && !goal.coveredOn;
  const showGoal = total > 0 && (goal.coveredOn !== null || goal.remaining !== 0);

  if (isUnknown) {
    return (
      <Card className={cn("flex flex-col", className)}>
        <CardHeader variant="panel" icon={TrendingUp} title="Salário do ciclo" />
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
    <Card className={cn("@container flex flex-col", className)}>
      <CardHeader variant="panel" icon={TrendingUp} title="Salário do ciclo" />

      <div className="grid gap-x-10 gap-y-8 @4xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="flex min-w-0 flex-col gap-5">
          <div>
            <p className="text-[13px] text-muted">Salário previsto</p>
            <div className="mt-1 flex flex-wrap items-center gap-x-3.5 gap-y-2">
              <p className="display text-[clamp(34px,4vw,40px)] leading-none text-ink">
                <BigMoney value={forecast} />
              </p>
              {change !== 0 && (
                <Badge tone={change > 0 ? "good" : "bad"}>
                  {change > 0 ? "+" : "−"}
                  {formatCurrencyBRL(Math.abs(change))} que o plano
                </Badge>
              )}
            </div>
            <p className="mt-2.5 text-[14px] text-muted">
              {openDays > 0
                ? `Previsto: o que já foi ganho mais ${formatCurrencyBRL(dailyPlan)} por dia útil ainda sem lançamento.`
                : "Todos os dias úteis do ciclo estão lançados."}
            </p>
          </div>

          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-[16px] border border-line bg-line">
            <Tile
              label={covers ? (openDays > 0 ? "Sobra prevista" : "Sobra no mês") : "Faltam no mês"}
              value={formatCurrencyBRL(Math.abs(leftover))}
              tone={covers ? "text-ink" : "text-bad"}
              detail={summary.total > 0 ? "salário previsto − gastos" : "sem gastos neste mês"}
            />
            <Tile
              label="Média por dia"
              value={workedDays > 0 ? formatCurrencyBRL(average) : "—"}
              detail={`plano: ${formatCurrencyBRL(dailyPlan)}`}
            />
            <Tile label="A lançar" value={formatCurrencyBRL(toLog)} detail={`${openDays} ${openDays === 1 ? "dia útil" : "dias úteis"}`}>
              {/* Os dias que já passaram sem lançamento são os que se esquecem: ficam à vista, com o caminho até eles. */}
              {firstPending && (
                <button
                  type="button"
                  onClick={() => onLogDay(firstPending.date)}
                  className="relative mt-0.5 flex cursor-pointer items-center gap-1.5 text-left text-[12px] font-medium leading-tight text-bad after:absolute after:-inset-x-1 after:-inset-y-2.5 hover:underline"
                >
                  <TriangleAlert className="h-3.5 w-3.5 flex-none" aria-hidden />
                  {pendingDays} {pendingDays === 1 ? "já passou" : "já passaram"} · lançar
                </button>
              )}
            </Tile>
            <Tile
              label="Plano do ciclo"
              value={formatCurrencyBRL(plan)}
              detail={`${workDays} dias úteis × ${formatCurrencyBRL(dailyPlan)}`}
            />
          </dl>

          {(showVerdict || showGoal) && (
            <div className="flex flex-col gap-2 rounded-[16px] bg-sunken p-4">
              {showVerdict && <ForecastVerdict month={month} forecast={forecast} expenses={summary.total} />}
              {showGoal && <GoalMessage month={month} goal={goal} isCurrent={isInProgress} />}
            </div>
          )}
        </div>

        <div className="flex min-w-0 flex-col">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
            <h3 className="text-[15px] font-semibold text-ink">Quanto o salário já cobriu das contas</h3>
            <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-[12.5px] text-muted">
              <LegendKey keyClassName="h-[3px] w-3 rounded-sm bg-surplus" label="Já ganho" />
              <LegendKey keyClassName="w-4 border-t-2 border-dashed border-faint" label="Previsto" />
              {coverageBands(summary).map((band) => (
                <LegendKey key={band.key} keyClassName={cn("h-3 w-3 rounded-[3px]", band.edge)} label={band.label} />
              ))}
            </ul>
          </div>
          <AccumulatedChart {...props} />
        </div>
      </div>
    </Card>
  );
}
