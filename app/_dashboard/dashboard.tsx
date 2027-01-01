"use client";

import { memo, useCallback, useEffect, useMemo, useState } from "react";
import { flushSync } from "react-dom";

import { usePageChrome, type PageChrome } from "@/components/layout/page-chrome";
import { LATE_TABLET_BOARD_CLASS, getBoardStyle } from "@/lib/board";
import { canOpenHouse } from "@/lib/house-access";
import { shiftMonth, todayDateValue } from "@/lib/month";
import { EMPTY_PAY_CYCLE } from "@/schemas/pay-cycle.schema";
import * as chartService from "@/services/chart.service";
import * as expenseService from "@/services/expense.service";
import * as houseShareService from "@/services/house-share.service";
import * as incomeService from "@/services/income.service";
import { getMonthlyInvestment } from "@/services/monthly-investment.service";
import * as payCycleService from "@/services/pay-cycle.service";
import * as overviewService from "@/services/overview.service";
import * as surplusService from "@/services/surplus.service";
import * as timeOffService from "@/services/time-off.service";
import * as yearService from "@/services/year.service";

import { BillsCard } from "./bills-card";
import { DASHBOARD_BOARD } from "./board-layout";
import { DashboardSkeleton } from "./dashboard-skeleton";
import { DataError } from "./data-status";
import { focusDayForm } from "./earning-form";
import { ExpenseSheet } from "./expense-sheet";
import { ForecastCard } from "./forecast-card";
import { preloadDashboardForms } from "./lazy-forms";
import { MonthPath } from "./month-path";
import { ReserveCard } from "./reserve-card";
import { TimeOffSheet } from "./time-off-sheet";
import { TrainingLinkCard } from "./training-link-card";
import { useAfterFirstPaint } from "./use-after-first-paint";
import { useSelectedMonth } from "./use-selected-month";
import { useStoredData } from "./use-stored-data";

// Escolher um dia ou abrir o painel muda o estado daqui: com `memo`, só redesenha o card cujas props mudaram.
// Por isso os cards recebem tudo por props, e o que vai para eles precisa ser estável (`data`, `useCallback`).
const Path = memo(MonthPath);
const Bills = memo(BillsCard);
const Forecast = memo(ForecastCard);
const Reserve = memo(ReserveCard);
const Training = memo(TrainingLinkCard);

export function Dashboard() {
  const state = useStoredData();
  const stored = state.status === "ready" ? state : null;
  const todayDate = todayDateValue();
  // O mês do ciclo do salário em que hoje cai (depois do fechamento, já é o seguinte): o padrão da tela e o destino de
  // "Mês atual". Antes de os dados chegarem vale o ciclo padrão, com o esqueleto na tela.
  const currentMonth = payCycleService.getPayMonth(todayDate, stored?.income.payCycle ?? EMPTY_PAY_CYCLE);
  const [month, setMonth] = useSelectedMonth(currentMonth);
  const [isAdding, setIsAdding] = useState(false);
  /** O dia em que a janela de folgas começa; `null` = fechada. */
  const [timeOffDate, setTimeOffDate] = useState<string | null>(null);
  const [range, setRange] = useState(12);
  const [pickedDate, setPickedDate] = useState<string | null>(null);
  const openForm = useCallback(() => setIsAdding(true), []);

  /** Abre um dia que ficou sem lançamento com o cursor nas horas: o formulário dele precisa já estar na tela. */
  const logDay = useCallback((date: string) => {
    flushSync(() => setPickedDate(date));
    focusDayForm();
  }, []);
  // As colunas de baixo e o rodapé entram depois que o topo já está na tela.
  const showRest = useAfterFirstPaint(stored !== null);
  // Com o resto já na tela, baixa o código dos formulários: o painel abre sem espera.
  useEffect(() => {
    if (showRest) preloadDashboardForms();
  }, [showRest]);

  const data = useMemo(() => {
    if (!stored) return null;
    const { expenses, income, portfolio, assets, workout, suggestions, linkedHouse } = stored;
    const summary = expenseService.summarizeMonth(expenses, month);
    // Todos os cards partem do mês escolhido no topo.
    const forecast = expenseService.getForecast(expenses, month, range);
    const earnings = incomeService.getCycleEarnings(income, month, todayDate);
    const balance = incomeService.getBalance(income, summary, todayDate);
    // Só existe num ciclo já fechado: aí a sugestão da sobra usa o que de fato sobrou.
    const close = overviewService.getMonthClose(earnings, summary, todayDate);
    const savingsMonth = overviewService.getSavingsMonth(month, income.payCycle, todayDate);
    const reserve = overviewService.getReserve(portfolio, assets, summary, savingsMonth);
    // A sugestão da sobra olha os meses seguintes por conta própria: não muda com o alcance escolhido na previsão.
    const upcoming = expenseService.getForecast(expenses, shiftMonth(month, 1), surplusService.SURPLUS_LOOKAHEAD_MONTHS);
    const hasExpenses = expenses.some((expense) => !expense.deletedAt);
    const surplus = hasExpenses
      ? surplusService.getSurplusPlan({
          balance,
          close,
          reserve,
          singles: summary.singleTotal,
          upcoming: incomeService.getBalances(income, upcoming, todayDate),
          hourlyRate: income.hourlyRate,
        })
      : null;
    return {
      hasExpenses,
      work: { hourlyRate: income.hourlyRate, hoursPerDay: income.hoursPerDay },
      dailyPlan: incomeService.getDailyPlan(income),
      hours: incomeService.getCycleHours(earnings.days, income.hoursPerDay),
      summary,
      houseNote: houseShareService.describeHouseShare(linkedHouse, month, todayDate),
      canPayHouse: canOpenHouse(linkedHouse),
      balance,
      earnings,
      reserve,
      surplus,
      investment: surplus
        ? getMonthlyInvestment({
            month,
            amount: surplus.investPlanned,
            cycleEnd: earnings.end,
            assets,
            savings: reserve.saved,
            suggestions,
          })
        : null,
      forecast,
      balances: incomeService.getBalances(income, forecast, todayDate),
      insights: chartService.getInsights(expenses, month),
      training: overviewService.getTrainingLink(workout, income, todayDate),
      year: yearService.getYearSummary(income, expenses, month, todayDate),
      // A janela de folgas começa em hoje ou, num mês que ainda vem, no ciclo dele.
      timeOffStart: timeOffService.getNextFreeWorkDay(income, earnings.start > todayDate ? earnings.start : todayDate),
    };
  }, [stored, month, todayDate, range]);

  // Sem um dia escolhido, a folga começa no próximo dia útil livre.
  const timeOffStart = data?.timeOffStart ?? todayDate;
  const planTimeOff = useCallback(() => setTimeOffDate(timeOffStart), [timeOffStart]);

  // O botão "Novo" do cabeçalho (no layout).
  const isReady = data !== null;
  const chrome = useMemo<PageChrome | null>(
    () => (isReady ? { addLabel: "Novo gasto", onAdd: openForm } : null),
    [isReady, openForm]
  );
  usePageChrome(chrome);

  if (!data) {
    return state.status === "error" ? <DataError /> : <DashboardSkeleton />;
  }

  // Dia em foco no lançamento: o escolhido ou, por padrão, hoje / o último lançado no ciclo.
  const { start, end, days } = data.earnings;
  const inCycle = (date: string) => date >= start && date <= end;
  const lastEntryDate = days.findLast((day) => day.amount !== null && !day.isTimeOff)?.date;
  const selectedDate = pickedDate !== null && inCycle(pickedDate)
    ? pickedDate
    : inCycle(todayDate)
      ? todayDate
      : (lastEntryDate ?? (end < todayDate ? end : start));

  const { hasExpenses } = data;
  const year = data.year.loggedMonths > 0 ? data.year : null;
  // Os cards que existem agora: a disposição de cada tamanho de tela se refaz sem os que faltam (e sem os que só
  // entram depois da primeira pintura).
  const present = new Set<string>();
  if (showRest) {
    present.add("bills");
    present.add("reserve");
    present.add("training");
    if (hasExpenses || year) present.add("forecast");
  }

  return (
    <>
      <Path
        month={month}
        currentMonth={currentMonth}
        onMonthChange={setMonth}
        earnings={data.earnings}
        summary={data.summary}
        hours={data.hours}
        dailyPlan={data.dailyPlan}
        hourlyRate={data.work.hourlyRate}
        hoursPerDay={data.work.hoursPerDay}
        today={todayDate}
        selectedDate={selectedDate}
        onSelectDate={setPickedDate}
        onLogDay={logDay}
        onPlanTimeOff={planTimeOff}
        onPlanTimeOffFrom={setTimeOffDate}
      />
      {/* Sem moldura: `BOARD` desenha cada tamanho de tela e cada card diz só o nome da sua área. */}
      {showRest && (
        <div className={LATE_TABLET_BOARD_CLASS} style={getBoardStyle(DASHBOARD_BOARD, present)}>
          <Bills
            summary={data.summary}
            houseNote={data.houseNote}
            canPayHouse={data.canPayHouse}
            installmentsLeft={data.insights.openTotal}
            balance={data.balance}
            surplus={data.surplus}
            investment={data.investment}
            onAddExpense={openForm}
            isFirstUse={!hasExpenses}
            className="min-w-0 [grid-area:bills]"
          />
          {(hasExpenses || year) && (
            <Forecast
              month={month}
              year={year}
              hasExpenses={hasExpenses}
              forecast={data.forecast}
              balances={data.balances}
              insights={data.insights}
              range={range}
              onRangeChange={setRange}
              dailyPlan={data.dailyPlan}
              className="min-w-0 [grid-area:forecast]"
            />
          )}
          {/* Cruza áreas: o guardado contra os compromissos do mês. */}
          <Reserve reserve={data.reserve} className="min-w-0 [grid-area:reserve]" />
          <Training link={data.training} className="min-w-0 [grid-area:training]" />
        </div>
      )}

      {timeOffDate !== null && (
        <TimeOffSheet today={todayDate} initialDate={timeOffDate} onClose={() => setTimeOffDate(null)} />
      )}
      {isAdding && <ExpenseSheet month={month} onClose={() => setIsAdding(false)} />}
    </>
  );
}
