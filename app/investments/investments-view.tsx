"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { usePageChrome, type PageChrome } from "@/components/layout/page-chrome";
import { Sheet } from "@/components/ui/sheet";
import { BOARD_CLASS, getBoardStyle } from "@/lib/board";
import { currentMonthKey, todayDateValue } from "@/lib/month";
import { cn, round2 } from "@/lib/utils";
import * as assetService from "@/services/asset.service";
import * as performanceService from "@/services/asset-performance.service";
import * as expenseService from "@/services/expense.service";
import * as incomeService from "@/services/income.service";
import * as investmentService from "@/services/investment.service";
import { getMonthSurplusPlan } from "@/services/month-surplus.service";
import * as overviewService from "@/services/overview.service";
import * as suggestionService from "@/services/suggestion.service";
import * as wealthService from "@/services/wealth-history.service";
import type { Asset } from "@/types/asset";
import type { Expense, Occurrence } from "@/types/expense";
import type { FreedomBill } from "@/services/financial-freedom.service";
import type { DividendsResult, QuotesResult } from "@/types/market";

import { DataError } from "../_dashboard/data-status";
import { useAfterFirstPaint } from "../_dashboard/use-after-first-paint";
import { useSelectedMonth } from "../_dashboard/use-selected-month";
import { useStoredData } from "../_dashboard/use-stored-data";
import { AssetsCard } from "./assets-card";
import { INVESTMENTS_BOARD } from "./board-layout";
import { DividendsCard } from "./dividends-card";
import { latestQuoteReference } from "./asset-format";
import { FreedomCard } from "./freedom-card";
import { InvestmentsHeader, type InvestmentsTab } from "./investments-header";
import { InvestmentsHero } from "./investments-hero";
import { InvestmentsSkeleton } from "./investments-skeleton";
import { InvestmentsStats } from "./investments-stats";
import { AssetForm, preloadInvestmentForms } from "./lazy-forms";
import { LimitsCard } from "./limits-card";
import { dividendsUrl, quotesUrl } from "./market-urls";
import type { WealthSnapshot } from "./purchase-preview";
import { PriceCeilingCard } from "./price-ceiling-card";
import { SuggestionsCard } from "./suggestions-card";
import { useMarketData } from "./use-market-data";
import { WorkMoneyCard } from "./work-money-card";

/** Quantos meses a reserva e a evolução olham. */
const PROJECTION_MONTHS = 12;

/** As contas do mês como degraus do "Viver de renda": nome e quanto custam por mês. */
function toBills(occurrences: Occurrence[]): FreedomBill[] {
  return occurrences.map(({ expense, amount }) => ({ id: expense.id, name: expense.name, monthly: amount }));
}

const NO_ASSETS: Asset[] = [];
const NO_EXPENSES: Expense[] = [];

/** A base dos cards abaixo do topo: a altura é a do conteúdo, e cada um diz a partir de qual tela estica até a da linha. */
const BELOW = "min-w-0 self-start";

export function InvestmentsView() {
  const [month, setMonth] = useSelectedMonth();
  const [isAddingAsset, setIsAddingAsset] = useState(false);
  // Não é guardada: a página abre sempre na carteira.
  const [tab, setTab] = useState<InvestmentsTab>("portfolio");
  const state = useStoredData();
  const today = todayDateValue();
  const currentMonth = currentMonthKey(today);
  const stored = state.status === "ready" ? state : null;
  const assets = stored?.assets ?? NO_ASSETS;
  const quotes = useMarketData<QuotesResult>(quotesUrl(assets));
  const dividends = useMarketData<DividendsResult>(dividendsUrl(assets));
  // As colunas de baixo entram depois que o topo já está na tela.
  const showRest = useAfterFirstPaint(stored !== null);
  // Com o resto já na tela, baixa o código dos formulários: o painel abre sem espera.
  useEffect(() => {
    if (showRest) preloadInvestmentForms();
  }, [showRest]);

  const portfolio = stored?.portfolio ?? null;
  const data = useMemo(() => {
    if (!portfolio) return null;
    return {
      rates: { cdiRate: portfolio.cdiRate, cdiPercent: portfolio.cdiPercent },
      invested: investmentService.summarizePortfolio(portfolio, month),
      // A reserva na lista de ativos e no patrimônio é a de hoje: vale o mês do calendário, não o que está na tela.
      reserveToday: investmentService.summarizePortfolio(portfolio, currentMonth),
      // O que a reserva rende nos próximos 12 meses, a partir de hoje (a faixa da reserva em "Ativos").
      reserveProjection:
        investmentService.getProjection(portfolio, currentMonth, PROJECTION_MONTHS).at(-1) ?? null,
    };
  }, [portfolio, month, currentMonth]);

  const market = useMemo(
    () =>
      assetService.summarizeAssets(
        assets,
        new Map((quotes.data?.quotes ?? []).map((quote) => [quote.symbol, quote]))
      ),
    [assets, quotes.data]
  );
  const payments = useMemo(
    () => assetService.getDividendPayments(assets, dividends.data?.events ?? [], today),
    [assets, dividends.data, today]
  );
  const dividendSummary = useMemo(() => assetService.summarizeDividends(payments, month), [payments, month]);
  const expenses = stored?.expenses ?? NO_EXPENSES;
  // Os limites medem o patrimônio todo: os ativos de hoje mais o guardado a CDI do mês do calendário.
  const savingsToday = data?.reserveToday.total ?? 0;
  const limits = useMemo(() => assetService.getAllocationChecks(market, savingsToday), [market, savingsToday]);
  // O patrimônio de hoje em pedaços, para o formulário de novo ativo mostrar o que a compra muda nele.
  const wealth = useMemo<WealthSnapshot>(
    () => ({
      classes: market.groups.map(({ assetClass, value }) => ({ assetClass, value })),
      savings: savingsToday,
    }),
    [market, savingsToday]
  );
  // A cobertura da reserva de hoje: o piso do card "Limites" e a fase da divisão da sobra.
  const coverage = useMemo(
    () =>
      portfolio
        ? overviewService.getReserve(portfolio, assets, expenseService.summarizeMonth(expenses, currentMonth), currentMonth)
        : null,
    [portfolio, assets, expenses, currentMonth]
  );
  const reserveCheck = useMemo(() => (coverage ? overviewService.getReserveCheck(coverage) : null), [coverage]);
  // A fatia de investir da sobra deste mês: o valor do próximo aporte nos limites.
  const income = stored?.income;
  const investBudget = useMemo(() => {
    if (!income || !coverage) return null;
    const plan = getMonthSurplusPlan({ income, expenses, reserve: coverage, month: currentMonth, today });
    return plan ? (plan.shares.find((share) => share.bucket === "invest")?.amount ?? 0) : null;
  }, [income, expenses, coverage, currentMonth, today]);
  // Os gastos de hoje (mês do calendário) contra o patrimônio de hoje: o card "Viver de renda".
  const currentCosts = useMemo(() => expenseService.summarizeMonth(expenses, currentMonth), [expenses, currentMonth]);
  // Os fixos do mês escolhido: o que os proventos cobrem em "Proventos".
  const selectedCosts = useMemo(() => expenseService.summarizeMonth(expenses, month), [expenses, month]);
  const fixedBills = useMemo(() => toBills(currentCosts.fixed), [currentCosts]);
  // A parcela que acaba neste mês não é um gasto a sustentar: fica fora da meta e da escada.
  const installmentBills = useMemo(
    () => toBills(expenseService.getContinuingInstallments(currentCosts)),
    [currentCosts]
  );
  const installmentMonthly = round2(installmentBills.reduce((sum, bill) => sum + bill.monthly, 0));
  const singleAverage = useMemo(() => expenseService.averageSingleTotal(expenses, currentMonth), [expenses, currentMonth]);
  // O ritmo de aporte do card "Viver de renda": a média de compras de ativos nos últimos 12 meses.
  const monthlyContribution = useMemo(
    () => assetService.summarizeContributions(assets, currentMonth).average,
    [assets, currentMonth]
  );
  // O aporte do mês escolhido, para a frase do patrimônio (o rendimento do mês fica no card escuro ao lado).
  const contributions = useMemo(() => assetService.summarizeContributions(assets, month), [assets, month]);
  // A pesquisa mensal de sugestões: a do mês escolhido (ou a mais recente antes dele), com o que já está na carteira marcado.
  const suggestions = stored?.suggestions;
  const pickedSuggestions = useMemo(
    () => (suggestions ? suggestionService.pickBatch(suggestions, month) : null),
    [suggestions, month]
  );
  const suggestionGroups = useMemo(
    () =>
      pickedSuggestions
        ? suggestionService.rankSuggestions(pickedSuggestions.batch, suggestionService.getOwnedTickers(assets))
        : [],
    [pickedSuggestions, assets]
  );
  const studyCount = useMemo(() => suggestionGroups.reduce((sum, group) => sum + group.items.length, 0), [suggestionGroups]);
  // Os combos do card "Limites" são sobre o aporte de agora: a pesquisa do mês do calendário, não a do mês na tela.
  const studyToday = useMemo(() => {
    const picked = suggestions ? suggestionService.pickBatch(suggestions, currentMonth) : null;
    if (!picked) return null;
    const groups = suggestionService.rankSuggestions(picked.batch, suggestionService.getOwnedTickers(assets));
    return { groups, researchedAt: picked.batch.researchedAt };
  }, [suggestions, currentMonth, assets]);
  const outdatedPrices = useMemo(() => assetService.getOutdatedPrices(market, today), [market, today]);
  const performance = useMemo(
    () => performanceService.getPerformance(assets, market, payments, portfolio?.cdiRate ?? 0, today),
    [assets, market, payments, portfolio?.cdiRate, today]
  );
  const tax = useMemo(() => performanceService.estimateSaleTax(market, today), [market, today]);
  const wealthHistory = useMemo(
    () => (portfolio ? wealthService.getWealthHistory(assets, portfolio, month, PROJECTION_MONTHS) : []),
    [assets, portfolio, month]
  );

  // O botão "Novo" do cabeçalho (no layout).
  const openAssetForm = useCallback(() => setIsAddingAsset(true), []);
  const isReady = stored !== null && data !== null;
  const hasAssets = assets.length > 0;
  const hasSavings = data !== null && data.invested.firstMonth !== null;
  const hasAny = hasSavings || hasAssets;
  const chrome = useMemo<PageChrome | null>(
    () => (isReady ? { addLabel: "Novo ativo", onAdd: openAssetForm } : null),
    [isReady, openAssetForm]
  );
  usePageChrome(chrome);

  if (!stored || !data) {
    return state.status === "error" ? <DataError /> : <InvestmentsSkeleton />;
  }

  const monthDividends = dividendSummary.received + dividendSummary.upcoming;
  const isLoadingQuotes = quotes.isLoading && !quotes.data;
  // Os cards que existem agora: a disposição de cada tamanho de tela se refaz sem os que faltam. O topo (patrimônio,
  // dinheiro trabalhando, faixa de números) já entra no primeiro desenho; o que vem depois, junto das colunas de baixo.
  const present = new Set(["head"]);
  const isStudy = tab === "study";
  if (!isStudy) present.add("hero");
  if (!isStudy && hasAny) present.add("work");
  if (!isStudy && hasAssets) present.add("stats");
  if (showRest && isStudy) {
    present.add("suggestions");
    present.add("ceiling");
  } else if (showRest) {
    present.add("assets");
    present.add("freedom");
    present.add("suggestions");
    present.add("ceiling");
    if (hasAssets) {
      present.add("div");
      if (limits.length > 0) present.add("limits");
    }
  }
  const workDays = incomeService.countWorkDays(month, stored.income.payCycle);
  const work = investmentService.getWorkEquivalent(
    { netYield: data.invested.netMonthYield, dividends: monthDividends },
    stored.income
  );
  return (
    <>
      {/* A mesma prancha do painel: uma disposição por tamanho de tela, cada card só diz o nome da sua área. */}
      <div className={BOARD_CLASS} style={getBoardStyle(INVESTMENTS_BOARD, present)}>
        <InvestmentsHeader
          tab={tab}
          onTabChange={setTab}
          studyCount={studyCount}
          month={month}
          currentMonth={currentMonth}
          onMonthChange={setMonth}
          reference={latestQuoteReference(market)}
          usage={quotes.data?.usage ?? null}
          isLoadingQuotes={isLoadingQuotes}
          className="min-w-0 [grid-area:head]"
        />
        {!isStudy && (
          <InvestmentsHero
            month={month}
            currentMonth={currentMonth}
            assets={market}
            savings={data.reserveToday.total}
            contributions={contributions}
            hasAssets={hasAssets}
            isFirstUse={!hasAny}
            className="min-w-0 [grid-area:hero]"
          />
        )}

        {!isStudy && hasAny && <WorkMoneyCard work={work} workDays={workDays} income={stored.income} className="min-w-0 [grid-area:work]" />}

        {!isStudy && hasAssets && (
          <InvestmentsStats
            assets={market}
            performance={performance}
            tax={tax}
            isLoadingQuotes={isLoadingQuotes}
            className="min-w-0 [grid-area:stats]"
          />
        )}


        {showRest && !isStudy && (
          <>
            <AssetsCard
              summary={market}
              reserve={data.reserveToday}
              reserveProjection={data.reserveProjection}
              quotes={{
                result: quotes.data,
                isLoading: quotes.isLoading,
                failed: quotes.failed,
                onReload: quotes.reload,
              }}
              onAdd={openAssetForm}
              // Esticados até a mesma altura (no máximo a de cada card), ativos e proventos terminam juntos.
              className={cn(BELOW, "lg:self-stretch [grid-area:assets]")}
            />

            {hasAssets && (
              <>
                <DividendsCard
                  summary={dividendSummary}
                  assets={assets}
                  status={{
                    result: dividends.data,
                    isLoading: dividends.isLoading,
                    failed: dividends.failed,
                    onReload: dividends.reload,
                  }}
                  fixedMonthly={selectedCosts.fixedTotal}
                  className={cn(BELOW, "lg:self-stretch [grid-area:div]")}
                />
                {/* Limites, aportes e evolução terminam juntos: esticam até a altura do maior. */}
                {limits.length > 0 && (
                  <LimitsCard
                    checks={limits}
                    reserveCheck={reserveCheck}
                    outdated={outdatedPrices}
                    investBudget={investBudget}
                    month={currentMonth}
                    study={studyToday}
                    summary={market}
                    savings={savingsToday}
                    isLoadingQuotes={isLoadingQuotes}
                    className={cn(BELOW, "lg:self-stretch [grid-area:limits]")}
                  />
                )}
              </>
            )}
            {/* Gastos fixos do painel contra o patrimônio de hoje: a conta é local, sem brapi além das cotações já pedidas. */}
            <FreedomCard
              month={currentMonth}
              fixedMonthly={currentCosts.fixedTotal}
              installmentMonthly={installmentMonthly}
              fixedBills={fixedBills}
              installmentBills={installmentBills}
              singleAverage={singleAverage}
              monthlyContribution={monthlyContribution}
              history={wealthHistory}
              netWorth={round2(market.value + savingsToday)}
              className={cn(BELOW, "lg:self-stretch [grid-area:freedom]")}
            />
          </>
        )}

        {showRest && isStudy && (
          <>
            {/* Só mostra o que foi importado: não precisa de ativos nem de dados da brapi. */}
            <SuggestionsCard
              picked={pickedSuggestions}
              groups={suggestionGroups}
              month={month}
              className={cn(BELOW, "[grid-area:suggestions]")}
            />
            {/* Só conta com números digitados: não precisa de ativos nem de dados da brapi. */}
            <PriceCeilingCard className={cn(BELOW, "[grid-area:ceiling]")} />
          </>
        )}
      </div>

      {isAddingAsset && (
        <Sheet
          variant="modal"
          title="Novo ativo"
          subtitle="Registre uma compra na sua carteira"
          onClose={() => setIsAddingAsset(false)}
        >
          <AssetForm month={currentMonth} wealth={wealth} onClose={() => setIsAddingAsset(false)} />
        </Sheet>
      )}
    </>
  );
}
