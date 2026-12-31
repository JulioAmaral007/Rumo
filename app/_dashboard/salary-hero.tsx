"use client";

import { TriangleAlert, TrendingUp } from "lucide-react";

import { BigMoney } from "@/components/ui/big-money";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatHours } from "@/lib/hours";
import { dayMonthLabel, monthName, shiftMonth } from "@/lib/month";
import { cn, formatCurrencyBRL, round2 } from "@/lib/utils";
import type { Coverage, CycleEarnings, CycleHours, CycleRecovery } from "@/types/income";
import type { MonthKey } from "@/types/month";

import { DayStrip } from "./day-strip";
import { SalaryChart } from "./salary-chart";

interface SalaryHeroProps {
  earnings: CycleEarnings;
  /** As contas do mês e as do mês anterior, para a variação. */
  expenses: number;
  previousExpenses: number;
  coverage: Coverage;
  recovery: CycleRecovery;
  hours: CycleHours;
  dailyPlan: number;
  hourlyRate: number;
  /** "YYYY-MM-DD" de hoje. */
  today: string;
  selectedDate: string;
  onSelectDate: (date: string) => void;
  /** Abre o formulário de um dia que ficou sem lançamento. */
  onLogDay: (date: string) => void;
  /** Abre a janela de folgas. */
  onPlanTimeOff: () => void;
  className?: string;
}

/** A pergunta do card: o salário paga as contas, e quando. */
function coverageTitle(month: MonthKey, expenses: number, { coveredOn, expectedOn }: Coverage): string {
  if (expenses === 0) return `Sem contas em ${monthName(month)}`;
  if (coveredOn) return `O salário cobriu as contas em ${dayMonthLabel(coveredOn)}`;
  if (expectedOn) return `O salário cobre as contas em ${dayMonthLabel(expectedOn)}`;
  return "O salário não cobre as contas deste mês";
}

interface FigureProps {
  label: string;
  value: string;
}

function Figure({ label, value }: FigureProps) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-[13px] text-muted">{label}</span>
      <span className="money text-[17px] font-bold text-ink sm:text-[19px]">{value}</span>
    </div>
  );
}

interface StatProps {
  label: string;
  value: string;
  detail: string;
  detailClassName?: string;
  className?: string;
  children?: React.ReactNode;
}

function Stat({ label, value, detail, detailClassName, className, children }: StatProps) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-0.5", className)}>
      <dt className="text-[13px] text-muted">{label}</dt>
      <dd className="money text-[17px] font-bold text-ink sm:text-[19px]">{value}</dd>
      <dd className={cn("text-[12.5px]", detailClassName ?? "text-faint")}>{detail}</dd>
      {children}
    </div>
  );
}

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

const dateList = new Intl.ListFormat("pt-BR", { type: "conjunction" });

/**
 * O card principal: quanto deve sobrar, o salário subindo dia a dia contra as contas, uma coluna por dia (onde se
 * escolhe o dia a lançar) e os números do ciclo.
 */
export function SalaryHero(props: SalaryHeroProps) {
  const { earnings, expenses, previousExpenses, coverage, recovery, hours, dailyPlan, hourlyRate, today, className } = props;
  const { selectedDate, onSelectDate, onLogDay, onPlanTimeOff } = props;
  const { month, days, end, total, forecast, plan, average, workedDays, openDays, pendingDays, isUnknown } = earnings;
  const isClosed = end < today;
  const leftover = round2(forecast - expenses);
  const planGap = round2(forecast - plan);
  const toLog = round2(Math.max(forecast - total, 0));
  const difference = previousExpenses > 0 && expenses > 0 ? round2(expenses - previousExpenses) : 0;
  // O dia mais antigo que já passou sem lançamento: é por ele que se começa.
  const firstPending =
    pendingDays > 0 ? days.find((day) => day.amount === null && day.planned > 0 && day.date < today) : undefined;
  const daysOff = days.filter((day) => day.isTimeOff).length;
  const holidays = days.filter((day) => day.holiday && day.amount === null);
  // Só o que muda de um ciclo para o outro: o resto as colunas já mostram.
  const notes = [
    openDays > 0 && !isUnknown && "Tracejado falta lançar.",
    recovery.recovered > 0 && "Listrado foi recuperado com extra.",
    holidays.length > 0 &&
      `${holidays.length === 1 ? "Feriado" : "Feriados"}: ${dateList.format(holidays.map((day) => dayMonthLabel(day.date)))}.`,
    daysOff > 0 && `${plural(daysOff, "folga planejada", "folgas planejadas")}.`,
  ]
    .filter(Boolean)
    .join(" ");

  const headline = isClosed
    ? `${leftover >= 0 ? "Sobra de" : "Faltou em"} ${monthName(month)}`
    : `${leftover >= 0 ? "Deve sobrar em" : "Deve faltar em"} ${monthName(month)}`;

  return (
    <Card id="resumo" className={cn("flex flex-col gap-4", className)}>
      {isUnknown ? (
        <div className="flex flex-col gap-2">
          <p className="text-[15px] font-medium text-muted">Sem salário lançado em {monthName(month)}</p>
          <p className="max-w-lg text-[14px] text-muted">
            Toque num dia abaixo para lançar as horas. As contas do mês somam{" "}
            <span className="money font-semibold text-ink">{formatCurrencyBRL(expenses)}</span>.
          </p>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
            <div className="flex flex-col gap-2.5">
              <p className="flex items-center gap-2.5 text-[15px] font-medium text-muted">
                <TrendingUp className="h-5 w-5 flex-none" strokeWidth={2} aria-hidden />
                {headline}
              </p>
              <p
                className={cn(
                  "text-[clamp(42px,9.6vw,72px)] leading-[0.9] font-bold tracking-[-0.055em]",
                  leftover < 0 ? "text-bad" : "text-ink"
                )}
              >
                <BigMoney value={Math.abs(leftover)} />
              </p>
            </div>
            <div className="flex gap-8">
              <Figure label={isClosed ? "Salário" : "Vai receber"} value={formatCurrencyBRL(forecast)} />
              <Figure label={isClosed ? "Contas" : "Vai pagar"} value={formatCurrencyBRL(expenses)} />
            </div>
          </div>

          <div className="flex flex-col gap-3 lg:flex-1">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <h2 className="text-[19px] leading-[1.15] font-bold tracking-[-0.03em] text-balance text-ink sm:text-[22px]">
                {coverageTitle(month, expenses, coverage)}
              </h2>
              {Math.abs(difference) >= 0.01 && (
                <p className={cn("rounded-[14px] bg-raised px-3 py-1.5 text-[13px] font-semibold", difference < 0 ? "text-good" : "text-bad")}>
                  {formatCurrencyBRL(Math.abs(difference))} {difference > 0 ? "a mais" : "a menos"} em contas que em{" "}
                  {monthName(shiftMonth(month, -1))}
                </p>
              )}
            </div>
            <SalaryChart earnings={earnings} expenses={expenses} coverage={coverage} today={today} />
          </div>
        </>
      )}

      <div className="flex flex-col gap-4">
        <DayStrip
          days={days}
          today={today}
          selectedDate={selectedDate}
          onSelectDate={onSelectDate}
          hourlyRate={hourlyRate}
          recovery={recovery}
          isUnknown={isUnknown}
        />
        <p className="text-[13px] text-muted">
          {notes}
          {!isClosed && (
            <>
              {" "}
              <button
                type="button"
                onClick={onPlanTimeOff}
                className="relative cursor-pointer font-semibold whitespace-nowrap text-ink underline underline-offset-[3px] after:absolute after:-inset-3 hover:opacity-80"
              >
                Planejar folgas
              </button>
            </>
          )}
        </p>
        {!isUnknown && isClosed && firstPending && (
          <div className="flex flex-wrap items-center gap-3 rounded-[18px] bg-bad-soft px-4 py-3.5">
            <TriangleAlert className="h-5 w-5 flex-none text-bad" aria-hidden />
            <p className="min-w-0 flex-[1_1_180px] text-[13px] text-ink">
              Ciclo fechado, {plural(pendingDays, "dia", "dias")} sem lançamento. {pendingDays === 1 ? "Ele entra" : "Eles entram"}{" "}
              no previsto: {formatCurrencyBRL(toLog)}.
            </p>
            <Button variant="outline" onClick={() => onLogDay(firstPending.date)}>
              Lançar
            </Button>
          </div>
        )}
      </div>

      {!isUnknown && (
        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 border-t border-line pt-4 lg:grid-cols-[repeat(5,auto)] lg:justify-between lg:gap-x-4">
          {/* No celular são duas colunas: o primeiro ocupa a linha, e os outros quatro formam pares. */}
          <Stat
            className="col-span-2 lg:col-span-1"
            label="Já ganhou"
            value={formatCurrencyBRL(total)}
            detail={`em ${plural(workedDays, "dia lançado", "dias lançados")}${hours.logged > 0 ? `, ${formatHours(hours.logged)}` : ""}`}
          />
          <Stat label="Média por dia" value={formatCurrencyBRL(average)} detail={`o plano é ${formatCurrencyBRL(dailyPlan)}`} />
          <Stat label="Falta lançar" value={formatCurrencyBRL(toLog)} detail={`em ${plural(openDays, "dia útil", "dias úteis")}`}>
            {!isClosed && firstPending && (
              <button
                type="button"
                onClick={() => onLogDay(firstPending.date)}
                className="relative flex cursor-pointer items-center gap-1.5 self-start text-left text-[12.5px] font-semibold text-bad after:absolute after:-inset-2 hover:underline"
              >
                <TriangleAlert className="h-3.5 w-3.5 flex-none" aria-hidden />
                {pendingDays === 1 ? "1 já passou" : `${pendingDays} já passaram`} · lançar
              </button>
            )}
          </Stat>
          <Stat
            label={planGap > 0 ? "Acima do plano" : planGap < 0 ? "Abaixo do plano" : "No plano"}
            value={formatCurrencyBRL(Math.abs(planGap))}
            detail={`plano de ${formatCurrencyBRL(plan)}`}
            detailClassName={planGap < 0 ? "text-bad" : undefined}
          />
          <Stat
            label={hours.difference > 0 ? "Horas acima" : hours.difference < 0 ? "Horas abaixo" : "Horas no plano"}
            value={formatHours(Math.abs(hours.difference))}
            detail={`plano de ${formatHours(hours.planned)}${hours.withoutHours > 0 ? `, sem contar ${plural(hours.withoutHours, "dia", "dias")} sem horas` : ""}`}
            detailClassName={hours.difference < 0 ? "text-bad" : undefined}
          />
        </dl>
      )}

    </Card>
  );
}
