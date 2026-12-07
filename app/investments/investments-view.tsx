"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Briefcase, ChartPie, Coins, Landmark } from "lucide-react";

import type { DockShortcuts } from "@/components/layout/mobile-dock";
import { usePageChrome, type PageChrome } from "@/components/layout/page-chrome";
import { Sheet } from "@/components/ui/sheet";
import { BOARD_CLASS, getBoardStyle, type BoardLayouts } from "@/lib/board";
import { currentMonthKey, todayDateValue } from "@/lib/month";
import * as assetService from "@/services/asset.service";
import * as expenseService from "@/services/expense.service";
import * as incomeService from "@/services/income.service";
import * as investmentService from "@/services/investment.service";
import * as overviewService from "@/services/overview.service";
import type { Asset } from "@/types/asset";
import type { Expense } from "@/types/expense";
import type { DividendClass, DividendsResult, QuotesResult } from "@/types/market";

import { DataStatus } from "../_dashboard/data-status";
import { StickyMonth } from "../_dashboard/sticky-month";
import { useAfterFirstPaint } from "../_dashboard/use-after-first-paint";
import { useSelectedMonth } from "../_dashboard/use-selected-month";
import { useStoredData } from "../_dashboard/use-stored-data";
import { AssetsCard } from "./assets-card";
import { ContributionsCard } from "./contributions-card";
import { DividendsCard } from "./dividends-card";
import { InvestmentsCard } from "./investments-card";
import { InvestmentsHero } from "./investments-hero";
import { InvestmentsStats } from "./investments-stats";
import { AssetForm, preloadInvestmentForms } from "./lazy-forms";
import { PerformanceCard } from "./performance-card";
import { useMarketData } from "./use-market-data";
import { WorkMoneyCard } from "./work-money-card";
import { YieldCard } from "./yield-card";

const YIELD_MONTHS = 12;

const NO_ASSETS: Asset[] = [];
const NO_EXPENSES: Expense[] = [];

/**
 * A disposição dos cards em cada tamanho de tela (ver `lib/board.ts` e o `BOARD` do painel). Quando não há ativos, o
 * rendimento ocupa o lugar dos proventos (`div`) e o resto se refaz sem o que falta.
 * - celular: uma coluna.
 * - tablet: duas colunas, com a lista de ativos alta ao lado do desempenho e dos aportes.
 * - notebook: 5 + 7, como o painel.
 * - tela larga: três faixas; os ativos ficam altos na esquerda.
 * - ultrawide: o resumo vira uma coluna fixa à esquerda e os cards se espalham ao lado dele.
 */
const BOARD: BoardLayouts = {
  phone: ["hero", "stats", "work", "div", "assets", "perf", "contrib", "saved", "yield"],
  tablet: ["hero:2", "stats:2", "work div", "assets perf", "assets contrib", "saved yield"],
  laptop: [
    "hero:12",
    "stats:12",
    "work:5 div:7",
    "assets:5 perf:7",
    "assets:5 contrib:7",
    "saved:5 yield:7",
  ],
  wide: [
    "hero:12",
    "stats:12",
    "work:4 div:8",
    "assets:4 perf:4 contrib:4",
    "assets:4 saved:4 yield:4",
  ],
  ultra: [
    "hero:5 stats:7",
    "hero:5 work:3 div:4",
    "assets:3 perf:5 saved:4",
    "assets:3 contrib:4 yield:5",
  ],
};

/** Os atalhos da barra do celular. Sem ativos não há card de proventos: o atalho leva aos ativos. */
function dockShortcuts(dividends: string): DockShortcuts {
  return [
    { icon: ChartPie, label: "Resumo", target: "resumo" },
    { icon: Coins, label: "Proventos", target: dividends },
    { icon: Briefcase, label: "Ativos", target: "ativos" },
    { icon: Landmark, label: "Guardado", target: "guardado" },
  ];
}
const DOCK = dockShortcuts("proventos");
const DOCK_WITHOUT_DIVIDENDS = dockShortcuts("ativos");

/** Os códigos de uma classe, sempre na mesma ordem: a URL só muda quando a carteira muda. */
function tickersOf(assets: Asset[], assetClass: DividendClass): string {
  return assets
    .filter((asset) => asset.assetClass === assetClass)
    .map((asset) => asset.ticker)
    .sort()
    .join(",");
}

/** Só o que ainda está na carteira precisa de cotação. */
function quotesUrl(assets: Asset[]): string | null {
  const held = assets.filter((asset) => assetService.getHolding(asset.operations).quantity > 0);
  const symbols = (["stock", "fii", "etf"] as const).map((item) => tickersOf(held, item)).filter(Boolean);
  return symbols.length > 0 ? `/api/quotes?symbols=${symbols.join(",")}` : null;
}

/** O vendido também entra: pode ter proventos de quando estava na carteira. */
function dividendsUrl(assets: Asset[]): string | null {
  const params = (["stock", "fii", "etf"] as const).flatMap((item) => {
    const symbols = tickersOf(assets, item);
    return symbols ? [`${item}=${symbols}`] : [];
  });
  return params.length > 0 ? `/api/dividends?${params.join("&")}` : null;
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
      // No patrimônio de hoje vale o mês do calendário, não o que está na tela.
      savingsToday: investmentService.summarizePortfolio(portfolio, today.slice(0, 7)).total,
      projection: investmentService.getProjection(portfolio, month, YIELD_MONTHS),
    };
  }, [portfolio, month, today]);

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
  const contributions = useMemo(() => assetService.summarizeContributions(assets, month), [assets, month]);

  // O botão "Novo" do cabeçalho e a barra do celular (no layout). Os atalhos só aparecem quando os cards para onde
  // eles rolam já existem.
  const openAssetForm = useCallback(() => setIsAddingAsset(true), []);
  const isReady = stored !== null && data !== null;
  const hasAssets = assets.length > 0;
  const chrome = useMemo<PageChrome | null>(
    () =>
      isReady
        ? {
            addLabel: "Novo ativo",
            onAdd: openAssetForm,
            shortcuts: showRest ? (hasAssets ? DOCK : DOCK_WITHOUT_DIVIDENDS) : null,
          }
        : null,
    [isReady, hasAssets, showRest, openAssetForm]
  );
  usePageChrome(chrome);

  if (!stored || !data) {
    return <DataStatus status={state.status === "loading" ? "loading" : "error"} />;
  }

  const hasSavings = data.invested.firstMonth !== null;
  const hasAny = hasSavings || hasAssets;
  const monthDividends = dividendSummary.received + dividendSummary.upcoming;
  // Os cards que existem agora: a disposição de cada tamanho de tela se refaz sem os que faltam.
  const present = new Set(["hero"]);
  if (hasAny) {
    present.add("stats");
    present.add("work");
    present.add("div");
  }
  if (showRest) {
    present.add("assets");
    present.add("saved");
    if (hasAssets) {
      present.add("perf");
      present.add("contrib");
      if (hasSavings) present.add("yield");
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
      <div className={BOARD_CLASS} style={getBoardStyle(BOARD, present)}>
        <InvestmentsHero
          month={month}
          currentMonth={currentMonth}
          onMonthChange={setMonth}
          assets={market}
          savings={data.savingsToday}
          passive={work}
          isFirstUse={!hasAny}
          isLoadingQuotes={quotes.isLoading && !quotes.data}
          className="min-w-0 [grid-area:hero]"
        />

        {hasAny && (
          <>
            <InvestmentsStats
              hasSavings={hasSavings}
              hasAssets={hasAssets}
              saved={data.invested.total}
              monthYield={data.invested.monthYield}
              monthDividends={monthDividends}
              yearDividends={dividendSummary.historyReceived}
              passive={work.amount}
              workDays={workDays}
              className="min-w-0 [grid-area:stats]"
            />
            <WorkMoneyCard
              month={month}
              work={work}
              workDays={workDays}
              income={stored.income}
              className="min-w-0 [grid-area:work]"
            />
            {/* Ao lado: os proventos ou, só com dinheiro guardado, o rendimento. */}
            {hasAssets ? (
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
                className="min-w-0 [grid-area:div]"
              />
            ) : (
              <YieldCard
                summary={data.invested}
                projection={data.projection}
                cdiRate={data.rates.cdiRate}
                className="min-w-0 [grid-area:div]"
              />
            )}
          </>
        )}

        {showRest && (
          <>
            <AssetsCard
              summary={market}
              savings={data.savingsToday}
              quotes={{
                result: quotes.data,
                isLoading: quotes.isLoading,
                failed: quotes.failed,
                onReload: quotes.reload,
              }}
              onAdd={openAssetForm}
              className="min-w-0 [grid-area:assets]"
            />
            {/* A `key` fecha o painel aberto ao trocar de mês: ele se refere ao mês anterior. */}
            <InvestmentsCard key={month} summary={data.invested} className="min-w-0 [grid-area:saved]" />

            {hasAssets && (
              <>
                <PerformanceCard summary={market} className="min-w-0 [grid-area:perf]" />
                <ContributionsCard summary={contributions} className="min-w-0 [grid-area:contrib]" />
                {hasSavings && (
                  <YieldCard
                    summary={data.invested}
                    projection={data.projection}
                    cdiRate={data.rates.cdiRate}
                    className="min-w-0 [grid-area:yield]"
                  />
                )}
              </>
            )}
          </>
        )}
      </div>

      {isAddingAsset && (
        <Sheet title="Novo ativo" onClose={() => setIsAddingAsset(false)}>
          <AssetForm onClose={() => setIsAddingAsset(false)} />
        </Sheet>
      )}
    </>
  );
}
