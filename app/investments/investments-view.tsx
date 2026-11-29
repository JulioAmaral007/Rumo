"use client";

import { useMemo } from "react";

import { Header } from "@/components/layout/header";
import { Button } from "@/components/ui/button";
import { openMonthKey, todayDateValue } from "@/lib/month";
import { cn } from "@/lib/utils";
import * as assetService from "@/services/asset.service";
import * as investmentService from "@/services/investment.service";
import type { Asset } from "@/types/asset";
import type { DividendClass, DividendsResult, QuotesResult } from "@/types/market";

import { DataStatus } from "../_dashboard/data-status";
import { MonthSwitcher } from "../_dashboard/month-switcher";
import { useSelectedMonth } from "../_dashboard/use-selected-month";
import { useStoredData } from "../_dashboard/use-stored-data";
import { AssetsCard } from "./assets-card";
import { DividendsCard } from "./dividends-card";
import { InvestmentsCard } from "./investments-card";
import { useMarketData } from "./use-market-data";
import { WealthCard } from "./wealth-card";
import { YieldCard } from "./yield-card";

const YIELD_MONTHS = 12;

const NO_ASSETS: Asset[] = [];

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
  const state = useStoredData();
  const today = todayDateValue();
  const openMonth = openMonthKey(today);
  const portfolio = state.status === "ready" ? state.portfolio : null;
  const assets = state.status === "ready" ? state.assets : NO_ASSETS;
  const quotes = useMarketData<QuotesResult>(quotesUrl(assets));
  const dividends = useMarketData<DividendsResult>(dividendsUrl(assets));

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

  const header = <Header current="investments" month={month} />;

  if (!data) {
    return (
      <>
        {header}
        <DataStatus status={state.status === "loading" ? "loading" : "error"} />
      </>
    );
  }

  const hasSavings = data.invested.firstMonth !== null;
  const hasAssets = assets.length > 0;
  const hasWealth = market.value > 0 || data.savingsToday > 0;

  return (
    <>
      {header}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4 sm:mb-7">
        {/* Proventos, guardado e rendimento partem do mês escolhido aqui; patrimônio e ativos são de hoje. */}
        <MonthSwitcher month={month} onMonthChange={setMonth} className="w-full sm:w-auto" />
        {month !== openMonth && <Button onClick={() => setMonth(openMonth)}>Mês atual</Button>}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:gap-5 lg:grid-cols-12">
        {hasWealth && <WealthCard assets={market} savings={data.savingsToday} className="min-w-0 lg:col-span-12" />}

        <AssetsCard
          summary={market}
          quotes={{ result: quotes.data, isLoading: quotes.isLoading, failed: quotes.failed, onReload: quotes.reload }}
          className={cn("min-w-0", hasAssets ? "lg:col-span-7" : "lg:col-span-12")}
        />
        {hasAssets && (
          <DividendsCard
            summary={assetService.summarizeDividends(payments, month)}
            assets={assets}
            status={{
              result: dividends.data,
              isLoading: dividends.isLoading,
              failed: dividends.failed,
              onReload: dividends.reload,
            }}
            className="min-w-0 lg:col-span-5"
          />
        )}

        {/* A `key` fecha o painel aberto ao trocar de mês: ele se refere ao mês anterior. */}
        <InvestmentsCard
          key={month}
          summary={data.invested}
          rates={data.rates}
          className={cn("min-w-0", hasSavings ? "lg:col-span-5" : "lg:col-span-12")}
        />
        {hasSavings && (
          <YieldCard
            summary={data.invested}
            projection={data.projection}
            cdiRate={data.rates.cdiRate}
            className="min-w-0 lg:col-span-7"
          />
        )}
      </div>
    </>
  );
}
