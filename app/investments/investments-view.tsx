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
import * as overviewService from "@/services/overview.service";
import * as suggestionService from "@/services/suggestion.service";
import * as wealthService from "@/services/wealth-history.service";
import type { Asset } from "@/types/asset";
import type { Expense } from "@/types/expense";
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
import { InvestmentsHeader } from "./investments-header";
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
import { WealthCard } from "./wealth-card";
import { WorkMoneyCard } from "./work-money-card";

/** Quantos meses a reserva e a evolução olham. */
const PROJECTION_MONTHS = 12;

const NO_ASSETS: Asset[] = [];
const NO_EXPENSES: Expense[] = [];

/** A base dos cards abaixo do topo: a altura é a do conteúdo, e cada um diz a partir de qual tela estica até a da linha. */
const BELOW = "min-w-0 self-start";

export function InvestmentsView() {
  const [month, setMonth] = useSelectedMonth();
  const [isAddingAsset, setIsAddingAsset] = useState(false);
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
  const coverage = useMemo(
    () =>
      overviewService.getPassiveCoverage(dividendSummary, expenseService.summarizeMonth(expenses, month).fixedTotal),
    [dividendSummary, expenses, month]
  );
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
  const reserveCheck = useMemo(
    () =>
      portfolio
        ? overviewService.getReserveCheck(
            overviewService.getReserve(
              portfolio,
              assets,
              expenseService.summarizeMonth(expenses, currentMonth),
              currentMonth
            )
          )
        : null,
    [portfolio, assets, expenses, currentMonth]
  );
  // Os gastos de hoje (mês do calendário) contra o patrimônio de hoje: o card "Viver de renda".
  const currentCosts = useMemo(() => expenseService.summarizeMonth(expenses, currentMonth), [expenses, currentMonth]);
  const singleAverage = useMemo(() => expenseService.averageSingleTotal(expenses, currentMonth), [expenses, currentMonth]);
  // O ritmo de aporte do card "Viver de renda": a média de compras de ativos nos últimos 12 meses.
  const monthlyContribution = useMemo(
    () => assetService.summarizeContributions(assets, currentMonth).average,
    [assets, currentMonth]
  );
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
  const present = new Set(["head", "hero"]);
  if (hasAny) present.add("work");
  if (hasAssets) present.add("stats");
  if (showRest) {
    present.add("assets");
    present.add("freedom");
    present.add("suggestions");
    present.add("ceiling");
    if (hasAny) present.add("evolution");
    if (hasAssets) {
      present.add("div");
      if (limits.length > 0) present.add("limits");
    }
  }
  const workDays = incomeService.countWorkDays(month);
  const work = investmentService.getWorkEquivalent(
    { netYield: data.invested.netMonthYield, dividends: monthDividends },
    stored.income
  );
  return (
    <>
      {/* A mesma prancha do painel: uma disposição por tamanho de tela, cada card só diz o nome da sua área. */}
      <div className={BOARD_CLASS} style={getBoardStyle(INVESTMENTS_BOARD, present)}>
        <InvestmentsHeader
          month={month}
          currentMonth={currentMonth}
          onMonthChange={setMonth}
          reference={latestQuoteReference(market)}
          usage={quotes.data?.usage ?? null}
          isLoadingQuotes={isLoadingQuotes}
          className="min-w-0 [grid-area:head]"
        />
        <InvestmentsHero
          month={month}
          currentMonth={currentMonth}
          assets={market}
          savings={data.reserveToday.total}
          passive={work}
          isFirstUse={!hasAny}
          className="min-w-0 [grid-area:hero]"
        />

        {hasAny && <WorkMoneyCard work={work} workDays={workDays} income={stored.income} className="min-w-0 [grid-area:work]" />}

        {hasAssets && (
          <InvestmentsStats
            assets={market}
            performance={performance}
            tax={tax}
            isLoadingQuotes={isLoadingQuotes}
            className="min-w-0 [grid-area:stats]"
          />
        )}

        {showRest && (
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
                  coverage={coverage}
                  assets={assets}
                  status={{
                    result: dividends.data,
                    isLoading: dividends.isLoading,
                    failed: dividends.failed,
                    onReload: dividends.reload,
                  }}
                  className={cn(BELOW, "lg:self-stretch [grid-area:div]")}
                />
                {/* Limites, aportes e evolução terminam juntos: esticam até a altura do maior. */}
                {limits.length > 0 && (
                  <LimitsCard
                    checks={limits}
                    reserveCheck={reserveCheck}
                    outdated={outdatedPrices}
                    isLoadingQuotes={isLoadingQuotes}
                    className={cn(BELOW, "lg:self-stretch [grid-area:limits]")}
                  />
                )}
              </>
            )}
            {hasAny && <WealthCard history={wealthHistory}className={cn(BELOW, "sm:self-stretch [grid-area:evolution]")} />}
            {/* Gastos fixos do painel contra o patrimônio de hoje: a conta é local, sem brapi além das cotações já pedidas. */}
            <FreedomCard
              month={currentMonth}
              fixedMonthly={currentCosts.fixedTotal}
              installmentMonthly={currentCosts.installmentTotal}
              singleAverage={singleAverage}
              monthlyContribution={monthlyContribution}
              netWorth={round2(market.value + savingsToday)}
              className={cn(BELOW, "[grid-area:freedom]")}
            />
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
