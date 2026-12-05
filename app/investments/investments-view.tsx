"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Briefcase, ChartPie, Coins, Landmark } from "lucide-react";

import type { DockShortcuts } from "@/components/layout/mobile-dock";
import { usePageChrome, type PageChrome } from "@/components/layout/page-chrome";
import { Sheet } from "@/components/ui/sheet";
import { currentMonthKey, todayDateValue } from "@/lib/month";
import { cn } from "@/lib/utils";
import * as assetService from "@/services/asset.service";
import * as incomeService from "@/services/income.service";
import * as investmentService from "@/services/investment.service";
import type { Asset } from "@/types/asset";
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
  const workDays = incomeService.countWorkDays(month);
  const work = investmentService.getWorkEquivalent(
    { netYield: data.invested.netMonthYield, dividends: monthDividends },
    stored.income
  );
  return (
    <>
      <StickyMonth month={month} onMonthChange={setMonth} />
      {/*
        A mesma grade do painel: o resumo e a faixa de números ocupam a largura toda, o dinheiro trabalhando divide a
        linha seguinte com os proventos (ou o rendimento); depois há duas colunas independentes, com o último card de
        cada uma esticando até o fim. No celular as colunas se desfazem (`contents`) e a ordem vem de `order-*`.
      */}
      <div className="grid grid-cols-1 gap-3 sm:gap-5 lg:grid-cols-12">
        <InvestmentsHero
          month={month}
          currentMonth={currentMonth}
          onMonthChange={setMonth}
          assets={market}
          savings={data.savingsToday}
          passive={work}
          isFirstUse={!hasAny}
          isLoadingQuotes={quotes.isLoading && !quotes.data}
          className="order-1 min-w-0 lg:col-span-12"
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
              className="order-1 min-w-0 lg:col-span-12"
            />
            <WorkMoneyCard
              month={month}
              work={work}
              workDays={workDays}
              income={stored.income}
              className="order-2 min-w-0 lg:col-span-5"
            />
            {/* Ao lado: os proventos ou, só com dinheiro guardado, o rendimento. */}
            {hasAssets ? (
              <DividendsCard
                summary={dividendSummary}
                assets={assets}
                status={{
                  result: dividends.data,
                  isLoading: dividends.isLoading,
                  failed: dividends.failed,
                  onReload: dividends.reload,
                }}
                className="order-3 min-w-0 lg:col-span-7"
              />
            ) : (
              <YieldCard
                summary={data.invested}
                projection={data.projection}
                cdiRate={data.rates.cdiRate}
                className="order-3 min-w-0 lg:col-span-7"
              />
            )}
          </>
        )}

        {showRest && (
          <>
            {/* Sem ativos não há a coluna da direita: os dois cards dividem a linha. */}
            <div
              className={cn(
                "contents lg:order-4 lg:flex lg:min-w-0 lg:gap-5",
                hasAssets ? "lg:col-span-5 lg:flex-col" : "lg:col-span-12"
              )}
            >
              <AssetsCard
                summary={market}
                quotes={{
                  result: quotes.data,
                  isLoading: quotes.isLoading,
                  failed: quotes.failed,
                  onReload: quotes.reload,
                }}
                onAdd={openAssetForm}
                className={cn("order-4 min-w-0", !hasAssets && "lg:flex-[5]")}
              />
              {/* A `key` fecha o painel aberto ao trocar de mês: ele se refere ao mês anterior. */}
              <InvestmentsCard
                key={month}
                summary={data.invested}
                className={cn("order-7 min-w-0", hasAssets ? "lg:flex-1" : "lg:flex-[7]")}
              />
            </div>

            {hasAssets && (
              <div className="contents lg:order-5 lg:col-span-7 lg:flex lg:min-w-0 lg:flex-col lg:gap-5">
                <PerformanceCard summary={market} className="order-5 min-w-0" />
                <ContributionsCard
                  summary={contributions}
                  className={cn("order-6 min-w-0", !hasSavings && "lg:flex-1")}
                />
                {hasSavings && (
                  <YieldCard
                    summary={data.invested}
                    projection={data.projection}
                    cdiRate={data.rates.cdiRate}
                    className="order-8 min-w-0 lg:flex-1"
                  />
                )}
              </div>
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
