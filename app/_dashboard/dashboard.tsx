"use client";

import { useMemo, useState } from "react";

import { Card } from "@/components/ui/card";
import { monthsBetween, openMonthKey, shiftMonth, todayDateValue } from "@/lib/month";
import { cn } from "@/lib/utils";
import * as chartService from "@/services/chart.service";
import * as expenseService from "@/services/expense.service";
import * as incomeService from "@/services/income.service";

import { AccumulatedCard } from "./accumulated-card";
import { BackupSection } from "./backup-section";
import { EarningsCalendar } from "./earnings-calendar";
import { ForecastSection } from "./forecast-section";
import { InstallmentsCard } from "./installments-card";
import { MobileDock } from "./mobile-dock";
import { MonthExpensesCard } from "./month-expenses-card";
import { MonthHero } from "./month-hero";
import { SavingsCard } from "./savings-card";
import { TopExpensesCard } from "./top-expenses-card";
import { useAfterFirstPaint } from "./use-after-first-paint";
import { useSelectedMonth } from "./use-selected-month";
import { useStoredData } from "./use-stored-data";

/** A linha das parcelas vai até a última delas, dentro destes limites. */
const MIN_TIMELINE_MONTHS = 6;
const MAX_TIMELINE_MONTHS = 24;

export function Dashboard() {
  const [month, setMonth] = useSelectedMonth();
  const [isAdding, setIsAdding] = useState(false);
  const [range, setRange] = useState(12);
  const [pickedDate, setPickedDate] = useState<string | null>(null);
  // Salário escolhido nas setas do calendário; vale enquanto o mês da página for o mesmo.
  const [pickedPay, setPickedPay] = useState<{ pageMonth: string; payMonth: string } | null>(null);
  const state = useStoredData();
  const todayDate = todayDateValue();
  // O mês das contas a pagar: até o dia 10 ainda é o anterior.
  const openMonth = openMonthKey(todayDate);
  // No mês atual, o calendário abre no ciclo de hoje: do dia 26 em diante já é o salário seguinte.
  const payMonth =
    pickedPay?.pageMonth === month
      ? pickedPay.payMonth
      : month === openMonth
        ? incomeService.getPayMonth(todayDate)
        : month;
  const stored = state.status === "ready" ? state : null;
  // As colunas de baixo e o rodapé entram depois que o topo já está na tela.
  const showRest = useAfterFirstPaint(stored !== null);

  const data = useMemo(() => {
    if (!stored) return null;
    const { expenses, income } = stored;
    const summary = expenseService.summarizeMonth(expenses, month);
    const forecast = expenseService.getForecast(expenses, openMonth, range);
    const insights = chartService.getInsights(expenses, openMonth);
    const timelineCount = Math.min(
      MAX_TIMELINE_MONTHS,
      Math.max(MIN_TIMELINE_MONTHS, insights.freeFrom ? monthsBetween(openMonth, insights.freeFrom) : 0)
    );
    return {
      hasExpenses: expenses.some((expense) => !expense.deletedAt),
      work: { hourlyRate: income.hourlyRate, hoursPerDay: income.hoursPerDay },
      dailyPlan: incomeService.getDailyPlan(income),
      summary,
      balance: incomeService.getBalance(income, summary, todayDate),
      cycle: incomeService.getPayCycle(month),
      earnings: incomeService.getCycleEarnings(income, payMonth, todayDate),
      earningsSummary: expenseService.summarizeMonth(expenses, payMonth),
      previousTotal: expenseService.summarizeMonth(expenses, shiftMonth(month, -1)).total,
      forecast,
      balances: incomeService.getBalances(income, forecast, todayDate),
      timelineCount,
      timeline: chartService.getTimeline(expenses, openMonth, timelineCount),
      insights,
    };
  }, [stored, month, payMonth, openMonth, todayDate, range]);

  if (state.status === "loading") return null;

  if (!data) {
    return (
      <div className="flex flex-col gap-2.5 sm:gap-3">
        <Card role="alert">
          <h1 className="font-display text-[17px] font-bold text-ink">Não foi possível ler seus dados</h1>
          <p className="mt-1 text-[13px] text-muted">
            O que está salvo neste navegador está ilegível ou o armazenamento está bloqueado. Nada foi apagado. Se
            você tiver um backup, importe-o abaixo.
          </p>
        </Card>
        <BackupSection />
      </div>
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

  function openForm() {
    setIsAdding(true);
    // Espera o formulário entrar na tela antes de rolar até ele.
    requestAnimationFrame(() => document.getElementById("gastos")?.scrollIntoView({ behavior: "smooth" }));
  }

  const { hasExpenses } = data;
  const hasRanking = data.summary.total > 0;
  const hasInstallments = hasExpenses && data.insights.nextRelief !== null;

  return (
    <div className="flex flex-col gap-2.5 sm:gap-3">
      {/*
        Grade de 12 colunas com cards de tamanhos diferentes. No desktop, uma faixa no topo (mês, calendário e
        acumulado) e duas colunas independentes embaixo, com o último card de cada uma esticando até o fim.
        No celular as colunas se desfazem (`contents`) e a ordem vem de `order-*`.
      */}
      <div className="grid grid-cols-1 gap-2.5 sm:gap-3 lg:grid-cols-12">
        <MonthHero
          summary={data.summary}
          previousTotal={data.previousTotal}
          balance={data.balance}
          cycle={data.cycle}
          work={data.work}
          openMonth={openMonth}
          today={todayDate}
          onMonthChange={setMonth}
          onAddExpense={openForm}
          className="order-1 min-w-0 lg:col-span-6 xl:col-span-4"
        />
        {/* O lançamento diário é a ação mais frequente: no celular vem logo após o total do mês. */}
        <EarningsCalendar
          key={payMonth}
          earnings={data.earnings}
          hourlyRate={data.work.hourlyRate}
          today={todayDate}
          selectedDate={selectedDate}
          onSelectDate={setPickedDate}
          onPayMonthChange={(next) => setPickedPay({ pageMonth: month, payMonth: next })}
          className="order-2 min-w-0 lg:col-span-6 xl:col-span-3"
        />
        <AccumulatedCard
          earnings={data.earnings}
          summary={data.earningsSummary}
          dailyPlan={data.dailyPlan}
          today={todayDate}
          selectedDate={selectedDate}
          onSelectDate={setPickedDate}
          className="order-3 min-w-0 lg:col-span-12 xl:col-span-5"
        />

        {showRest && (
          <>
            <div
              className={cn(
                "contents lg:order-4 lg:flex lg:min-w-0 lg:flex-col lg:gap-3",
                hasExpenses ? "lg:col-span-5 xl:col-span-4" : "lg:col-span-12"
              )}
            >
              {/* `key` fecha edições abertas ao trocar de mês: elas se referem ao mês anterior. */}
              <div className={cn("order-4 flex min-w-0 flex-col", !hasRanking && "lg:flex-1")}>
                <MonthExpensesCard
                  key={month}
                  summary={data.summary}
                  isAdding={isAdding}
                  onAddingChange={setIsAdding}
                  isFirstUse={!hasExpenses}
                />
              </div>
              {hasRanking && (
                <TopExpensesCard summary={data.summary} className="order-5 min-w-0 lg:flex-1" />
              )}
            </div>

            {hasExpenses && (
              <div className="contents lg:order-5 lg:col-span-7 lg:flex lg:min-w-0 lg:flex-col lg:gap-3 xl:col-span-8">
                <ForecastSection
                  forecast={data.forecast}
                  balances={data.balances}
                  range={range}
                  onRangeChange={setRange}
                  selectedMonth={month}
                  onSelectMonth={setMonth}
                  className="order-6 min-w-0"
                />
                {/* A partir de 1280px, parcelas e o que dá pra juntar dividem a linha. */}
                <div className="contents lg:order-7 lg:flex lg:flex-1 lg:flex-col lg:gap-3 xl:flex-row">
                  {hasInstallments && (
                    <InstallmentsCard
                      insights={data.insights}
                      rows={data.timeline}
                      count={data.timelineCount}
                      today={openMonth}
                      selectedMonth={month}
                      className="order-7 min-w-0 xl:flex-1"
                    />
                  )}
                  <SavingsCard
                    balances={data.balances}
                    selectedMonth={month}
                    onSelectMonth={setMonth}
                    className="order-8 min-w-0 lg:flex-1"
                  />
                </div>
              </div>
            )}
          </>
        )}
      </div>
      {showRest && (
        <>
          <BackupSection />
          {/* Os atalhos só aparecem quando os cards para onde eles rolam já existem. */}
          <MobileDock hasFuture={hasExpenses} onAddExpense={openForm} />
        </>
      )}
    </div>
  );
}
