"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Briefcase, ChartPie, Coins, TrendingUp } from "lucide-react";

import type { DockShortcuts } from "@/components/layout/mobile-dock";
import { usePageChrome, type PageChrome } from "@/components/layout/page-chrome";
import { Sheet } from "@/components/ui/sheet";
import { BOARD_CLASS, getBoardStyle } from "@/lib/board";
import { currentMonthKey, todayDateValue } from "@/lib/month";
import { cn } from "@/lib/utils";
import * as assetService from "@/services/asset.service";
import * as performanceService from "@/services/asset-performance.service";
import * as contributionPlanService from "@/services/contribution-plan.service";
import * as expenseService from "@/services/expense.service";
import * as incomeService from "@/services/income.service";
import * as investmentService from "@/services/investment.service";
import * as overviewService from "@/services/overview.service";
import * as wealthService from "@/services/wealth-history.service";
import type { Asset } from "@/types/asset";
import type { Expense } from "@/types/expense";
import type { DividendsResult, QuotesResult } from "@/types/market";

import { DataError } from "../_dashboard/data-status";
import { StickyMonth } from "../_dashboard/sticky-month";
import { useAfterFirstPaint } from "../_dashboard/use-after-first-paint";
import { useSelectedMonth } from "../_dashboard/use-selected-month";
import { useStoredData } from "../_dashboard/use-stored-data";
import { AssetsCard } from "./assets-card";
import { INVESTMENTS_BOARD } from "./board-layout";
import { ContributionsCard } from "./contributions-card";
import { DividendsCard } from "./dividends-card";
import { latestQuoteReference } from "./asset-format";
import { InvestmentsHeader } from "./investments-header";
import { InvestmentsHero } from "./investments-hero";
import { InvestmentsSkeleton } from "./investments-skeleton";
import { InvestmentsStats } from "./investments-stats";
import { AssetForm, preloadInvestmentForms } from "./lazy-forms";
import { LimitsCard } from "./limits-card";
import { dividendsUrl, quotesUrl } from "./market-urls";
import { NextContributionCard } from "./next-contribution-card";
import type { WealthSnapshot } from "./purchase-preview";
import { useMarketData } from "./use-market-data";
import { WealthCard } from "./wealth-card";
import { WorkMoneyCard } from "./work-money-card";

/** Quantos meses a reserva e a evolução olham. */
const PROJECTION_MONTHS = 12;

const NO_ASSETS: Asset[] = [];
const NO_EXPENSES: Expense[] = [];

/** A base dos cards abaixo do topo: a altura é a do conteúdo, e cada um diz a partir de qual tela estica até a da linha. */
const BELOW = "min-w-0 self-start";

/**
 * Os atalhos da barra do celular. Sem ativos não há card de proventos, e sem nada guardado nem comprado não há
 * evolução: o atalho leva a um card que existe.
 */
function dockShortcuts(dividends: string, evolution: string): DockShortcuts {
  return [
    { icon: ChartPie, label: "Resumo", target: "resumo" },
    { icon: Coins, label: "Proventos", target: dividends },
    { icon: Briefcase, label: "Ativos", target: "ativos" },
    { icon: TrendingUp, label: "Evolução", target: evolution },
  ];
}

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
  const outdatedPrices = useMemo(() => assetService.getOutdatedPrices(market, today), [market, today]);
  const contributions = useMemo(() => assetService.summarizeContributions(assets, month), [assets, month]);
  // O próximo aporte usa o ritmo de hoje, não o do mês que está na tela.
  const pace = useMemo(() => assetService.summarizeContributions(assets, currentMonth).average, [assets, currentMonth]);
  const plan = useMemo(
    () =>
      contributionPlanService.getContributionPlan({
        summary: market,
        savings: savingsToday,
        limits,
        reserveCheck,
        average: pace,
      }),
    [market, savingsToday, limits, reserveCheck, pace]
  );
  const performance = useMemo(
    () => performanceService.getPerformance(assets, market, payments, portfolio?.cdiRate ?? 0, today),
    [assets, market, payments, portfolio?.cdiRate, today]
  );
  const tax = useMemo(() => performanceService.estimateSaleTax(market, today), [market, today]);
  const wealthHistory = useMemo(
    () => (portfolio ? wealthService.getWealthHistory(assets, portfolio, month, PROJECTION_MONTHS) : []),
    [assets, portfolio, month]
  );

  // O botão "Novo" do cabeçalho e a barra do celular (no layout). Os atalhos só aparecem quando os cards para onde
  // eles rolam já existem.
  const openAssetForm = useCallback(() => setIsAddingAsset(true), []);
  const isReady = stored !== null && data !== null;
  const hasAssets = assets.length > 0;
  const hasSavings = data !== null && data.invested.firstMonth !== null;
  const hasAny = hasSavings || hasAssets;
  const chrome = useMemo<PageChrome | null>(
    () =>
      isReady
        ? {
            addLabel: "Novo ativo",
            onAdd: openAssetForm,
            shortcuts: showRest ? dockShortcuts(hasAssets ? "proventos" : "ativos", hasAny ? "evolucao" : "ativos") : null,
          }
        : null,
    [isReady, hasAssets, hasAny, showRest, openAssetForm]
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
    if (hasAny) present.add("evolution");
    if (hasAssets) {
      present.add("div");
      present.add("contrib");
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
      <StickyMonth month={month} onMonthChange={setMonth} />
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
            next={plan && <NextContributionCard plan={plan} />}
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
                <ContributionsCard summary={contributions} className={cn(BELOW, "sm:self-stretch [grid-area:contrib]")} />
              </>
            )}
            {hasAny && <WealthCard history={wealthHistory}className={cn(BELOW, "sm:self-stretch [grid-area:evolution]")} />}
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
