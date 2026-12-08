"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChartColumn, Clock, ListChecks, Wallet } from "lucide-react";

import type { DockShortcuts } from "@/components/layout/mobile-dock";
import { usePageChrome, type PageChrome } from "@/components/layout/page-chrome";
import { Sheet } from "@/components/ui/sheet";
import { LATE_TABLET_BOARD_CLASS, getBoardStyle } from "@/lib/board";
import { currentMonthKey, monthsBetween, shiftMonth, todayDateValue } from "@/lib/month";
import type { MonthKey } from "@/types/month";
import * as chartService from "@/services/chart.service";
import * as expenseService from "@/services/expense.service";
import * as incomeService from "@/services/income.service";
import * as overviewService from "@/services/overview.service";
import * as surplusService from "@/services/surplus.service";

import { AccumulatedCard } from "./accumulated-card";
import { DASHBOARD_BOARD } from "./board-layout";
import { DashboardSkeleton } from "./dashboard-skeleton";
import { DataError } from "./data-status";
import { focusDayForm } from "./earning-form";
import { EarningsCalendar } from "./earnings-calendar";
import { ForecastSection } from "./forecast-section";
import { InstallmentsCard } from "./installments-card";
import { ExpenseForm, preloadDashboardForms } from "./lazy-forms";
import { MonthExpensesCard } from "./month-expenses-card";
import { MonthCloseCard } from "./month-close-card";
import { MonthHeading } from "./month-heading";
import { MonthHero } from "./month-hero";
import { ReserveCard } from "./reserve-card";
import { StickyMonth } from "./sticky-month";
import { SurplusCard } from "./surplus-card";
import { TodayCard } from "./today-card";
import { TopExpensesCard } from "./top-expenses-card";
import { TrainingCard } from "./training-card";
import { useAfterFirstPaint } from "./use-after-first-paint";
import { useSelectedMonth } from "./use-selected-month";
import { useStoredData } from "./use-stored-data";

// Escolher um dia ou abrir o painel muda o estado daqui: com `memo`, só redesenha o card cujas props mudaram.
// Por isso os cards recebem tudo por props, e o que vai para eles precisa ser estável (`data`, `useCallback`).
const Heading = memo(MonthHeading);
const Hero = memo(MonthHero);
const Today = memo(TodayCard);
const Calendar = memo(EarningsCalendar);
const Accumulated = memo(AccumulatedCard);
const MonthExpenses = memo(MonthExpensesCard);
const TopExpenses = memo(TopExpensesCard);
const Forecast = memo(ForecastSection);
const Installments = memo(InstallmentsCard);
const Close = memo(MonthCloseCard);
const Reserve = memo(ReserveCard);
const Training = memo(TrainingCard);
const Surplus = memo(SurplusCard);

/**
 * Os atalhos da barra do celular. "Hoje" leva ao cartão "Lançar hoje", já com o cursor nas horas: lançar as horas é o que
 * se faz todo dia. Sem gastos não há gráficos do futuro: o último leva aos gastos.
 */
function dockShortcuts(future: string, onToday: () => void): DockShortcuts {
  return [
    { icon: Wallet, label: "Mês", target: "mes" },
    { icon: Clock, label: "Hoje", target: "hoje", onSelect: onToday },
    { icon: ListChecks, label: "Gastos", target: "gastos" },
    { icon: ChartColumn, label: "Futuro", target: future },
  ];
}

/** A linha das parcelas vai até a última delas, dentro destes limites. */
const MIN_TIMELINE_MONTHS = 6;
const MAX_TIMELINE_MONTHS = 24;

export function Dashboard() {
  const [month, setMonth] = useSelectedMonth();
  const [isAdding, setIsAdding] = useState(false);
  const [range, setRange] = useState(12);
  const [pickedDate, setPickedDate] = useState<string | null>(null);
  // Pedido para pôr o cursor nas horas de um dia, assim que o calendário do mês certo estiver na tela.
  const [focusRequest, setFocusRequest] = useState<{ month: MonthKey } | null>(null);
  const handledFocus = useRef<{ month: MonthKey } | null>(null);
  const state = useStoredData();
  const openForm = useCallback(() => setIsAdding(true), []);
  const todayDate = todayDateValue();
  // O mês do calendário: o padrão da tela e o destino de "Mês atual".
  const currentMonth = currentMonthKey(todayDate);
  // O salário em que hoje cai: do dia 26 em diante é o do mês seguinte.
  const todayPayMonth = incomeService.getPayMonth(todayDate);

  /** Abre o formulário de um dia (indo para o mês do ciclo dele, se preciso) com o cursor nas horas. */
  const openDay = useCallback(
    (date: string, dayMonth: MonthKey) => {
      setPickedDate(date);
      setFocusRequest({ month: dayMonth });
      if (dayMonth !== month) setMonth(dayMonth);
    },
    [month, setMonth]
  );
  const logToday = useCallback(() => openDay(todayDate, todayPayMonth), [openDay, todayDate, todayPayMonth]);
  const logPendingDay = useCallback((date: string) => openDay(date, month), [openDay, month]);
  // O calendário só existe no mês certo depois de a URL mudar: o foco espera por ele.
  useEffect(() => {
    if (!focusRequest || focusRequest.month !== month || handledFocus.current === focusRequest) return;
    handledFocus.current = focusRequest;
    focusDayForm();
  }, [focusRequest, month]);
  const stored = state.status === "ready" ? state : null;
  // As colunas de baixo e o rodapé entram depois que o topo já está na tela.
  const showRest = useAfterFirstPaint(stored !== null);
  // Com o resto já na tela, baixa o código dos formulários: o painel abre sem espera.
  useEffect(() => {
    if (showRest) preloadDashboardForms();
  }, [showRest]);

  const data = useMemo(() => {
    if (!stored) return null;
    const { expenses, income, portfolio, assets, workout } = stored;
    const summary = expenseService.summarizeMonth(expenses, month);
    // Todos os cards partem do mês escolhido no topo.
    const forecast = expenseService.getForecast(expenses, month, range);
    const insights = chartService.getInsights(expenses, month);
    const timelineCount = Math.min(
      MAX_TIMELINE_MONTHS,
      Math.max(MIN_TIMELINE_MONTHS, insights.freeFrom ? monthsBetween(month, insights.freeFrom) : 0)
    );
    const earnings = incomeService.getCycleEarnings(income, month, todayDate);
    const balance = incomeService.getBalance(income, summary, todayDate);
    // Só um mês que já fechou tem fechamento; antes disso o card nem aparece.
    const close = overviewService.getMonthClose(earnings, summary, todayDate);
    const reserve = overviewService.getReserve(portfolio, assets, summary, month);
    // A sugestão da sobra olha os meses seguintes por conta própria: não muda com o alcance escolhido na previsão.
    const upcoming = expenseService.getForecast(expenses, shiftMonth(month, 1), surplusService.SURPLUS_LOOKAHEAD_MONTHS);
    return {
      hasExpenses: expenses.some((expense) => !expense.deletedAt),
      work: { hourlyRate: income.hourlyRate, hoursPerDay: income.hoursPerDay },
      dailyPlan: incomeService.getDailyPlan(income),
      summary,
      balance,
      earnings,
      close,
      reserve,
      surplus: surplusService.getSurplusPlan({
        balance,
        close,
        reserve,
        upcoming: incomeService.getBalances(income, upcoming, todayDate),
        hourlyRate: income.hourlyRate,
      }),
      trainingLink: overviewService.getTrainingLink(workout, income, todayDate),
      previousTotal: expenseService.summarizeMonth(expenses, shiftMonth(month, -1)).total,
      forecast,
      balances: incomeService.getBalances(income, forecast, todayDate),
      timelineCount,
      timeline: chartService.getTimeline(expenses, month, timelineCount),
      insights,
    };
  }, [stored, month, todayDate, range]);

  // O botão "Novo" do cabeçalho e a barra do celular (no layout). Os atalhos só aparecem quando os cards para onde
  // eles rolam já existem.
  const isReady = data !== null;
  const hasExpenses = data?.hasExpenses ?? false;
  const shortcuts = useMemo(
    () => dockShortcuts(hasExpenses ? "futuro" : "gastos", logToday),
    [hasExpenses, logToday]
  );
  const chrome = useMemo<PageChrome | null>(
    () =>
      isReady
        ? {
            addLabel: "Novo gasto",
            onAdd: openForm,
            shortcuts: showRest ? shortcuts : null,
          }
        : null,
    [isReady, showRest, openForm, shortcuts]
  );
  usePageChrome(chrome);

  if (!data) {
    return state.status === "error" ? <DataError /> : <DashboardSkeleton />;
  }

  // Dia em foco no calendário e no acumulado: o escolhido ou, por padrão, hoje / o último lançado no ciclo.
  const { start, end, days } = data.earnings;
  const inCycle = (date: string) => date >= start && date <= end;
  const lastEntryDate = days.findLast((day) => day.amount !== null)?.date;
  const selectedDate = pickedDate !== null && inCycle(pickedDate)
    ? pickedDate
    : inCycle(todayDate)
      ? todayDate
      : (lastEntryDate ?? (end < todayDate ? end : start));

  const hasRanking = data.summary.total > 0;
  const hasInstallments = hasExpenses && data.insights.nextRelief !== null;
  // Os cards que existem agora: a disposição de cada tamanho de tela se refaz sem os que faltam (e sem os que só
  // entram depois da primeira pintura).
  const present = new Set(["hero", "today", "calendar", "salary"]);
  if (data.close) present.add("close");
  if (showRest) {
    present.add("expenses");
    present.add("reserve");
    present.add("training");
    if (hasRanking) present.add("weight");
    if (hasExpenses) {
      // Sem gastos a "sobra" seria o salário inteiro: não há o que sugerir ainda.
      if (data.surplus) present.add("surplus");
      present.add("forecast");
      if (hasInstallments) present.add("installments");
    }
  }

  return (
    <>
      <StickyMonth month={month} onMonthChange={setMonth} />
      <div className="flex flex-col gap-4 sm:gap-5 2xl:gap-6">
        <Heading
          month={month}
          onMonthChange={setMonth}
          earnings={data.earnings}
          currentMonth={currentMonth}
          today={todayDate}
        />
        {/* Sem moldura: `BOARD` desenha cada tamanho de tela e cada card diz só o nome da sua área. */}
        <div className={LATE_TABLET_BOARD_CLASS} style={getBoardStyle(DASHBOARD_BOARD, present)}>
          <Hero
            summary={data.summary}
            previousTotal={data.previousTotal}
            balance={data.balance}
            currentMonth={currentMonth}
            className="min-w-0 [grid-area:hero]"
          />
          {/* O lançamento diário é a ação mais frequente: fica ao lado do resumo, e é ele o formulário do dia escolhido no calendário. */}
          <Today
            earnings={data.earnings}
            selectedDate={selectedDate}
            today={todayDate}
            hourlyRate={data.work.hourlyRate}
            hoursPerDay={data.work.hoursPerDay}
            className="min-w-0 [grid-area:today]"
          />
          {/* Num mês que já fechou, o resultado vem logo depois do resumo: é o que se abre o mês passado para ver. */}
          {data.close && <Close close={data.close} work={data.work} className="min-w-0 [grid-area:close]" />}
          <Accumulated
            earnings={data.earnings}
            summary={data.summary}
            dailyPlan={data.dailyPlan}
            today={todayDate}
            selectedDate={selectedDate}
            onSelectDate={setPickedDate}
            onLogDay={logPendingDay}
            className="min-w-0 [grid-area:salary]"
          />
          <Calendar
            key={month}
            earnings={data.earnings}
            hourlyRate={data.work.hourlyRate}
            hoursPerDay={data.work.hoursPerDay}
            today={todayDate}
            selectedDate={selectedDate}
            onSelectDate={setPickedDate}
            // A partir de 1024px os cards da linha têm a mesma altura; abaixo, o calendário fica com a dele.
            className="min-w-0 self-start lg:self-stretch [grid-area:calendar]"
          />

          {showRest && (
            <>
              {/* `key` fecha edições abertas ao trocar de mês: elas se referem ao mês anterior. */}
              <MonthExpenses
                key={month}
                summary={data.summary}
                onAddExpense={openForm}
                isFirstUse={!hasExpenses}
                className="min-w-0 [grid-area:expenses]"
              />
              {hasRanking && <TopExpenses summary={data.summary} className="min-w-0 [grid-area:weight]" />}

              {hasExpenses && (
                <>
                  {data.surplus && <Surplus plan={data.surplus} className="min-w-0 [grid-area:surplus]" />}
                  {hasInstallments && (
                    <Installments
                      insights={data.insights}
                      rows={data.timeline}
                      count={data.timelineCount}
                      month={month}
                      className="min-w-0 [grid-area:installments]"
                    />
                  )}
                  <Forecast
                    forecast={data.forecast}
                    balances={data.balances}
                    range={range}
                    onRangeChange={setRange}
                    dailyPlan={data.dailyPlan}
                    className="min-w-0 [grid-area:forecast]"
                  />
                </>
              )}

              {/* Cruzam áreas: o guardado contra os gastos fixos, e o treino contra as horas trabalhadas. */}
              <Reserve reserve={data.reserve} className="min-w-0 [grid-area:reserve]" />
              <Training link={data.trainingLink} className="min-w-0 [grid-area:training]" />
            </>
          )}
        </div>
      </div>

      {isAdding && (
        <Sheet title="Novo gasto" onClose={() => setIsAdding(false)}>
          {/* A `key` recomeça o formulário se o mês mudar com ele aberto. */}
          <ExpenseForm key={month} month={month} onClose={() => setIsAdding(false)} />
        </Sheet>
      )}
    </>
  );
}
