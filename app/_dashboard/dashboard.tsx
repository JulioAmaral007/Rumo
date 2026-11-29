"use client";

import { memo, useCallback, useMemo, useState } from "react";
import { Loader2, Plus } from "lucide-react";

import { Header } from "@/components/layout/header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Sheet } from "@/components/ui/sheet";
import { monthsBetween, openMonthKey, shiftMonth, todayDateValue } from "@/lib/month";
import { cn } from "@/lib/utils";
import { dataStore } from "@/repositories/data-store";
import * as chartService from "@/services/chart.service";
import * as expenseService from "@/services/expense.service";
import * as incomeService from "@/services/income.service";
import * as investmentService from "@/services/investment.service";

import { AccumulatedCard } from "./accumulated-card";
import { BackupSection } from "./backup-section";
import { EarningsCalendar } from "./earnings-calendar";
import { ExpenseForm } from "./expense-form";
import { ForecastSection } from "./forecast-section";
import { InstallmentsCard } from "./installments-card";
import { InvestmentsCard } from "./investments-card";
import { MobileDock } from "./mobile-dock";
import { MonthExpensesCard } from "./month-expenses-card";
import { MonthHero } from "./month-hero";
import { SavingsCard } from "./savings-card";
import { StatsStrip } from "./stats-strip";
import { TopExpensesCard } from "./top-expenses-card";
import { useAfterFirstPaint } from "./use-after-first-paint";
import { useSelectedMonth } from "./use-selected-month";
import { useStoredData } from "./use-stored-data";
import { YieldCard } from "./yield-card";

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
const Investments = memo(InvestmentsCard);
const Yield = memo(YieldCard);
const Backup = memo(BackupSection);
const Dock = memo(MobileDock);

const YIELD_MONTHS = 12;

/** A linha das parcelas vai até a última delas, dentro destes limites. */
const MIN_TIMELINE_MONTHS = 6;
const MAX_TIMELINE_MONTHS = 24;

export function Dashboard() {
  const [month, setMonth] = useSelectedMonth();
  const [isAdding, setIsAdding] = useState(false);
  const [range, setRange] = useState(12);
  const [pickedDate, setPickedDate] = useState<string | null>(null);
  const state = useStoredData();
  const openForm = useCallback(() => setIsAdding(true), []);
  const todayDate = todayDateValue();
  // O mês das contas a pagar: até o dia 10 ainda é o anterior.
  const openMonth = openMonthKey(todayDate);
  const stored = state.status === "ready" ? state : null;
  // As colunas de baixo e o rodapé entram depois que o topo já está na tela.
  const showRest = useAfterFirstPaint(stored !== null);

  const data = useMemo(() => {
    if (!stored) return null;
    const { expenses, income, portfolio } = stored;
    const summary = expenseService.summarizeMonth(expenses, month);
    // Todos os cards partem do mês escolhido no topo.
    const forecast = expenseService.getForecast(expenses, month, range);
    const insights = chartService.getInsights(expenses, month);
    const timelineCount = Math.min(
      MAX_TIMELINE_MONTHS,
      Math.max(MIN_TIMELINE_MONTHS, insights.freeFrom ? monthsBetween(month, insights.freeFrom) : 0)
    );
    return {
      hasExpenses: expenses.some((expense) => !expense.deletedAt),
      work: { hourlyRate: income.hourlyRate, hoursPerDay: income.hoursPerDay },
      dailyPlan: incomeService.getDailyPlan(income),
      summary,
      balance: incomeService.getBalance(income, summary, todayDate),
      earnings: incomeService.getCycleEarnings(income, month, todayDate),
      previousTotal: expenseService.summarizeMonth(expenses, shiftMonth(month, -1)).total,
      forecast,
      balances: incomeService.getBalances(income, forecast, todayDate),
      timelineCount,
      timeline: chartService.getTimeline(expenses, month, timelineCount),
      insights,
      rates: { cdiRate: portfolio.cdiRate, cdiPercent: portfolio.cdiPercent },
      invested: investmentService.summarizePortfolio(portfolio, month),
      projection: investmentService.getProjection(portfolio, month, YIELD_MONTHS),
    };
  }, [stored, month, todayDate, range]);

  if (state.status === "loading") {
    return (
      <>
        <Header />
        <p role="status" className="flex items-center justify-center gap-2.5 py-16 text-[13px] text-muted">
          <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> Carregando seus dados…
        </p>
      </>
    );
  }

  if (!data) {
    return (
      <>
        <Header />
        <Card role="alert">
          <h1 className="text-[17px] font-semibold text-ink">Não foi possível carregar seus dados</h1>
          <p className="mt-1.5 text-[13px] text-muted">
            O banco não respondeu ou devolveu algo que o app não entende. Nada foi apagado. Confira a internet e tente
            de novo.
          </p>
          <Button variant="outline" onClick={() => void dataStore.retry()} className="mt-4">
            Tentar de novo
          </Button>
        </Card>
      </>
    );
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

  const { hasExpenses } = data;
  const hasRanking = data.summary.total > 0;
  const hasInstallments = hasExpenses && data.insights.nextRelief !== null;
  const hasInvestments = data.invested.firstMonth !== null;

  return (
    <>
      <Header>
        {/* No celular quem adiciona é a barra inferior. */}
        <Button className="hidden sm:inline-flex" onClick={openForm}>
          <Plus className="h-[18px] w-[18px]" /> Novo gasto
        </Button>
      </Header>

      {/*
        Grade de 12 colunas: o mês e a faixa de números ocupam a largura toda, ganhos e salário dividem a linha
        seguinte; depois há duas colunas independentes, com o último card de cada uma esticando até o fim, e por
        último a linha do dinheiro guardado.
        No celular as colunas se desfazem (`contents`) e a ordem vem de `order-*`.
      */}
      <div className="grid grid-cols-1 gap-3 sm:gap-5 lg:grid-cols-12">
        <Hero
          summary={data.summary}
          previousTotal={data.previousTotal}
          balance={data.balance}
          earnings={data.earnings}
          work={data.work}
          dailyPlan={data.dailyPlan}
          openMonth={openMonth}
          today={todayDate}
          onMonthChange={setMonth}
          className="order-1 min-w-0 lg:col-span-12"
        />
        {/* Num mês passado sem lançamento não há o que contar. */}
        {!data.earnings.isUnknown && (
          <Stats earnings={data.earnings} className="order-1 min-w-0 lg:col-span-12" />
        )}
        {/* O lançamento diário é a ação mais frequente: no celular vem logo após o resumo do mês e seus números. */}
        <Calendar
          key={month}
          earnings={data.earnings}
          hourlyRate={data.work.hourlyRate}
          hoursPerDay={data.work.hoursPerDay}
          today={todayDate}
          selectedDate={selectedDate}
          onSelectDate={setPickedDate}
          className="order-2 min-w-0 lg:col-span-5"
        />
        <Accumulated
          earnings={data.earnings}
          summary={data.summary}
          dailyPlan={data.dailyPlan}
          today={todayDate}
          selectedDate={selectedDate}
          onSelectDate={setPickedDate}
          className="order-3 min-w-0 lg:col-span-7"
        />

        {showRest && (
          <>
            <div
              className={cn(
                "contents lg:order-4 lg:flex lg:min-w-0 lg:flex-col lg:gap-5",
                hasExpenses ? "lg:col-span-5" : "lg:col-span-12"
              )}
            >
              {/* `key` fecha edições abertas ao trocar de mês: elas se referem ao mês anterior. */}
              <div className={cn("order-4 flex min-w-0 flex-col", !hasRanking && "lg:flex-1")}>
                <MonthExpenses
                  key={month}
                  summary={data.summary}
                  onAddExpense={openForm}
                  isFirstUse={!hasExpenses}
                />
              </div>
              {hasRanking && (
                <TopExpenses summary={data.summary} className="order-5 min-w-0 lg:flex-1" />
              )}
            </div>

            {hasExpenses && (
              <div className="contents lg:order-5 lg:col-span-7 lg:flex lg:min-w-0 lg:flex-col lg:gap-5">
                <Forecast
                  forecast={data.forecast}
                  balances={data.balances}
                  range={range}
                  onRangeChange={setRange}
                  className="order-6 min-w-0"
                />
                {/* A partir de 1280px, parcelas e o que dá pra juntar dividem a linha. */}
                <div className="contents lg:order-7 lg:flex lg:flex-1 lg:flex-col lg:gap-5 xl:flex-row">
                  {hasInstallments && (
                    <Installments
                      insights={data.insights}
                      rows={data.timeline}
                      count={data.timelineCount}
                      month={month}
                      className="order-7 min-w-0 xl:flex-1"
                    />
                  )}
                  <Savings
                    balances={data.balances}
                    className="order-8 min-w-0 lg:flex-1"
                  />
                </div>
              </div>
            )}

            <Investments
              summary={data.invested}
              rates={data.rates}
              className={cn("order-9 min-w-0 lg:order-6", hasInvestments ? "lg:col-span-5" : "lg:col-span-12")}
            />
            {hasInvestments && (
              <Yield
                summary={data.invested}
                projection={data.projection}
                cdiRate={data.rates.cdiRate}
                className="order-10 min-w-0 lg:order-7 lg:col-span-7"
              />
            )}
          </>
        )}
      </div>
      {showRest && (
        <>
          <Backup />
          {/* Os atalhos só aparecem quando os cards para onde eles rolam já existem. */}
          <Dock hasFuture={hasExpenses} onAddExpense={openForm} />
        </>
      )}

      {isAdding && (
        <Sheet title="Novo gasto" onClose={() => setIsAdding(false)}>
          {/* A `key` recomeça o formulário se o mês mudar com ele aberto. */}
          <ExpenseForm key={month} month={month} onClose={() => setIsAdding(false)} />
        </Sheet>
      )}
    </>
  );
}
