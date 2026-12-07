"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChartColumn, Clock, ListChecks, Wallet } from "lucide-react";

import type { DockShortcuts } from "@/components/layout/mobile-dock";
import { usePageChrome, type PageChrome } from "@/components/layout/page-chrome";
import { Sheet } from "@/components/ui/sheet";
import { BOARD_CLASS, getBoardStyle, type BoardLayouts } from "@/lib/board";
import { currentMonthKey, monthsBetween, shiftMonth, todayDateValue } from "@/lib/month";
import type { MonthKey } from "@/types/month";
import * as chartService from "@/services/chart.service";
import * as expenseService from "@/services/expense.service";
import * as incomeService from "@/services/income.service";
import * as overviewService from "@/services/overview.service";

import { AccumulatedCard } from "./accumulated-card";
import { DataStatus } from "./data-status";
import { EarningsCalendar, focusDayForm } from "./earnings-calendar";
import { ForecastSection } from "./forecast-section";
import { InstallmentsCard } from "./installments-card";
import { ExpenseForm, preloadDashboardForms } from "./lazy-forms";
import { MonthExpensesCard } from "./month-expenses-card";
import { MonthCloseCard } from "./month-close-card";
import { MonthHero } from "./month-hero";
import { ReserveCard } from "./reserve-card";
import { SavingsCard } from "./savings-card";
import { StatsStrip } from "./stats-strip";
import { StickyMonth } from "./sticky-month";
import { TopExpensesCard } from "./top-expenses-card";
import { TrainingCard } from "./training-card";
import { useAfterFirstPaint } from "./use-after-first-paint";
import { useSelectedMonth } from "./use-selected-month";
import { useStoredData } from "./use-stored-data";

// Escolher um dia ou abrir o painel muda o estado daqui: com `memo`, só redesenha o card cujas props mudaram.
// Por isso os cards recebem tudo por props, e o que vai para eles precisa ser estável (`data`, `useCallback`).
const Hero = memo(MonthHero);
const Stats = memo(StatsStrip);
const Calendar = memo(EarningsCalendar);
const Accumulated = memo(AccumulatedCard);
const MonthExpenses = memo(MonthExpensesCard);
const TopExpenses = memo(TopExpensesCard);
const Forecast = memo(ForecastSection);
const Installments = memo(InstallmentsCard);
const Savings = memo(SavingsCard);
const Close = memo(MonthCloseCard);
const Reserve = memo(ReserveCard);
const Training = memo(TrainingCard);

/**
 * Os atalhos da barra do celular. "Hoje" leva ao calendário, já com o formulário do dia aberto: lançar as horas é o que
 * se faz todo dia. Sem gastos não há gráficos do futuro: o último leva aos gastos.
 */
function dockShortcuts(future: string, onToday: () => void): DockShortcuts {
  return [
    { icon: Wallet, label: "Mês", target: "mes" },
    { icon: Clock, label: "Hoje", target: "ganhos", onSelect: onToday },
    { icon: ListChecks, label: "Gastos", target: "gastos" },
    { icon: ChartColumn, label: "Futuro", target: future },
  ];
}

/**
 * A disposição dos cards em cada tamanho de tela (`lib/board.ts`): cada linha é `card:colunas`; um nome repetido nas
 * linhas de baixo é um card alto. O que não existe (sem gastos, sem parcelas, mês aberto) some e os vizinhos ocupam o lugar.
 * - celular: uma coluna, na ordem de uso (resumo, lançar o dia, gastos, futuro).
 * - tablet: duas colunas; o calendário e o salário abrem, a lista de gastos corre ao lado da previsão.
 * - notebook: 5 + 7; a lista de gastos e o ranking à esquerda, os gráficos à direita.
 * - tela larga: 4 + 8; as parcelas e o que dá pra juntar dividem a linha embaixo da previsão.
 * - ultrawide: o resumo vira uma coluna fixa à esquerda e os cards se espalham em quatro faixas ao lado dele.
 */
const BOARD: BoardLayouts = {
  phone: ["hero", "stats", "close", "cal", "acc", "exp", "top", "fc", "ins", "sav", "res", "trn"],
  tablet: [
    "hero:2",
    "stats:2",
    "close:2",
    "cal acc",
    "exp fc",
    "exp ins",
    "top sav",
    "res sav",
    "trn:2",
  ],
  laptop: [
    "hero:12",
    "stats:12",
    "close:12",
    "cal:5 acc:7",
    "exp:5 fc:7",
    "exp:5 ins:7",
    "top:5 sav:7",
    "res:5 sav:7",
    "trn:12",
  ],
  wide: [
    "hero:12",
    "stats:12",
    "close:12",
    "cal:4 acc:8",
    "exp:4 fc:8",
    "exp:4 ins:4 sav:4",
    "top:4 ins:4 sav:4",
    "res:4 trn:8",
  ],
  ultra: [
    "hero:5 stats:7",
    "hero:5 close:7",
    "hero:5 cal:3 acc:4",
    "exp:3 fc:5 ins:4",
    "exp:3 sav:5 top:4",
    "res:4 trn:8",
  ],
};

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
    return {
      hasExpenses: expenses.some((expense) => !expense.deletedAt),
      work: { hourlyRate: income.hourlyRate, hoursPerDay: income.hoursPerDay },
      dailyPlan: incomeService.getDailyPlan(income),
      summary,
      balance: incomeService.getBalance(income, summary, todayDate),
      earnings,
      // Só um mês que já fechou tem fechamento; antes disso o card nem aparece.
      close: overviewService.getMonthClose(earnings, summary, todayDate),
      reserve: overviewService.getReserve(portfolio, assets, summary, month),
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
            quickAction: { label: "Lançar hoje", icon: Clock, onClick: logToday },
            shortcuts: showRest ? shortcuts : null,
          }
        : null,
    [isReady, showRest, openForm, logToday, shortcuts]
  );
  usePageChrome(chrome);

  if (!data) {
    return <DataStatus status={state.status === "loading" ? "loading" : "error"} />;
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
  // Os cards que existem agora: a disposição de cada tamanho de tela se refaz sem os que faltam.
  const present = new Set(["hero", "cal", "acc"]);
  if (!data.earnings.isUnknown) present.add("stats");
  if (data.close) present.add("close");
  if (showRest) {
    present.add("exp");
    present.add("res");
    present.add("trn");
    if (hasRanking) present.add("top");
    if (hasExpenses) {
      present.add("fc");
      present.add("sav");
    }
    if (hasInstallments) present.add("ins");
  }

  return (
    <>
      <StickyMonth month={month} onMonthChange={setMonth} />
      {/*
        Sem moldura e sem colunas fixas: `BOARD` desenha uma disposição por tamanho de tela e cada card diz só o nome
        da sua área. A ordem do celular também vem de lá.
      */}
      <div className={BOARD_CLASS} style={getBoardStyle(BOARD, present)}>
        <Hero
          summary={data.summary}
          previousTotal={data.previousTotal}
          balance={data.balance}
          earnings={data.earnings}
          dailyPlan={data.dailyPlan}
          currentMonth={currentMonth}
          today={todayDate}
          onMonthChange={setMonth}
          className="min-w-0 [grid-area:hero]"
        />
        {/* Num mês passado sem lançamento não há o que contar. */}
        {!data.earnings.isUnknown && (
          <Stats
            earnings={data.earnings}
            today={todayDate}
            onLogDay={logPendingDay}
            className="min-w-0 [grid-area:stats]"
          />
        )}
        {/* Num mês que já fechou, o resultado vem logo depois dos números: é o que se abre o mês passado para ver. */}
        {data.close && <Close close={data.close} work={data.work} className="min-w-0 [grid-area:close]" />}
        {/* O lançamento diário é a ação mais frequente: no celular vem logo após o resumo do mês e seus números. */}
        <Calendar
          key={month}
          earnings={data.earnings}
          hourlyRate={data.work.hourlyRate}
          hoursPerDay={data.work.hoursPerDay}
          today={todayDate}
          selectedDate={selectedDate}
          onSelectDate={setPickedDate}
          className="min-w-0 [grid-area:cal]"
        />
        <Accumulated
          earnings={data.earnings}
          summary={data.summary}
          dailyPlan={data.dailyPlan}
          today={todayDate}
          selectedDate={selectedDate}
          onSelectDate={setPickedDate}
          className="min-w-0 [grid-area:acc]"
        />

        {showRest && (
          <>
            {/* `key` fecha edições abertas ao trocar de mês: elas se referem ao mês anterior. */}
            <div className="flex min-w-0 flex-col [grid-area:exp]">
              <MonthExpenses
                key={month}
                summary={data.summary}
                onAddExpense={openForm}
                isFirstUse={!hasExpenses}
              />
            </div>
            {hasRanking && <TopExpenses summary={data.summary} className="min-w-0 [grid-area:top]" />}

            {hasExpenses && (
              <>
                <Forecast
                  forecast={data.forecast}
                  balances={data.balances}
                  range={range}
                  onRangeChange={setRange}
                  className="min-w-0 [grid-area:fc]"
                />
                {hasInstallments && (
                  <Installments
                    insights={data.insights}
                    rows={data.timeline}
                    count={data.timelineCount}
                    month={month}
                    className="min-w-0 [grid-area:ins]"
                  />
                )}
                <Savings balances={data.balances} className="min-w-0 [grid-area:sav]" />
              </>
            )}

            {/* Cruzam áreas: o guardado contra os gastos fixos, e o treino contra as horas trabalhadas. */}
            <Reserve reserve={data.reserve} month={month} className="min-w-0 [grid-area:res]" />
            <Training link={data.trainingLink} className="min-w-0 [grid-area:trn]" />
          </>
        )}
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
