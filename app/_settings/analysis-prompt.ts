/**
 * O que a exportação e a análise com IA dividem: as cotações e os proventos pelos mesmos endereços da tela de
 * investimentos (o cache da brapi vale, nada de consulta extra) e o prompt montado com a carteira de hoje.
 */
import { currentMonthKey, shiftMonth, todayDateValue } from "@/lib/month";
import * as performanceService from "@/services/asset-performance.service";
import * as assetService from "@/services/asset.service";
import * as expenseService from "@/services/expense.service";
import * as incomeService from "@/services/income.service";
import * as analysisService from "@/services/investment-analysis.service";
import * as investmentService from "@/services/investment.service";
import * as overviewService from "@/services/overview.service";
import * as surplusService from "@/services/surplus.service";
import type { Asset } from "@/types/asset";
import type { Expense } from "@/types/expense";
import type { Income } from "@/types/income";
import type { Portfolio } from "@/types/investment";
import type { MonthKey } from "@/types/month";
import type { Reserve, SurplusPlan } from "@/types/overview";
import type { DividendsResult, Quote, QuotesResult } from "@/types/market";

import { describeAssetClass, latestQuoteReference } from "../investments/asset-format";
import { dividendsUrl, quotesUrl } from "../investments/market-urls";

/** Sem resposta, segue assim mesmo: o preço digitado ou o médio, dito na origem do preço. */
async function fetchJson<T>(url: string | null): Promise<T | null> {
  if (!url) return null;
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return (await response.json()) as T;
  } catch (error) {
    console.error("[export:market]", error);
    return null;
  }
}

export async function fetchQuotes(assets: Asset[]): Promise<Quote[]> {
  return (await fetchJson<QuotesResult>(quotesUrl(assets)))?.quotes ?? [];
}

async function fetchMarket(assets: Asset[]) {
  const [quotes, dividends] = await Promise.all([fetchQuotes(assets), fetchJson<DividendsResult>(dividendsUrl(assets))]);
  return { quotes, events: dividends?.events ?? [] };
}

export interface PromptData {
  assets: Asset[];
  portfolio: Portfolio;
  expenses: Expense[];
  income: Income;
  /** Horizonte e tolerância a perdas, como a pessoa escreveu; vazio deixa a linha para preencher. */
  horizon?: string;
}

/**
 * A sobra do mês e a divisão dela, do mesmo jeito que o painel calcula para o card "O que fazer com a sobra" (ver
 * `dashboard.tsx`): as fatias da reserva e de investir são o dinheiro novo para aportar.
 */
function getSurplus(income: Income, expenses: Expense[], coverage: Reserve, month: MonthKey, today: string): SurplusPlan | null {
  const monthSummary = expenseService.summarizeMonth(expenses, month);
  const earnings = incomeService.getCycleEarnings(income, month, today);
  const upcoming = expenseService.getForecast(expenses, shiftMonth(month, 1), surplusService.SURPLUS_LOOKAHEAD_MONTHS);
  return surplusService.getSurplusPlan({
    balance: incomeService.getBalance(income, monthSummary, today),
    close: overviewService.getMonthClose(earnings, monthSummary, today),
    reserve: coverage,
    upcoming: incomeService.getBalances(income, upcoming, today),
    hourlyRate: income.hourlyRate,
  });
}

/** O prompt com a carteira de hoje. */
export async function buildPrompt({ assets, portfolio, expenses, income, horizon }: PromptData): Promise<string> {
  const today = todayDateValue();
  const month = currentMonthKey(today);
  const { quotes, events } = await fetchMarket(assets);
  const summary = assetService.summarizeAssets(assets, new Map(quotes.map((quote) => [quote.symbol, quote])));
  const reserve = investmentService.summarizePortfolio(portfolio, month);
  const payments = assetService.getDividendPayments(assets, events, today);
  const coverage = overviewService.getReserve(portfolio, assets, expenseService.summarizeMonth(expenses, month), month);

  return analysisService.buildAnalysisPrompt({
    today,
    assets,
    summary,
    reserve,
    rates: { cdiRate: portfolio.cdiRate, cdiPercent: portfolio.cdiPercent },
    limits: assetService.getAllocationChecks(summary, reserve.total),
    dividends: assetService.summarizeDividends(payments, month),
    contributions: assetService.summarizeContributions(assets, month),
    coverage,
    reserveCheck: overviewService.getReserveCheck(coverage),
    performance: performanceService.getPerformance(assets, summary, payments, portfolio.cdiRate, today),
    tax: performanceService.estimateSaleTax(summary, today),
    quotesReference: latestQuoteReference(summary),
    describeClass: describeAssetClass,
    surplus: getSurplus(income, expenses, coverage, month, today),
    horizon,
  });
}

/** Há o que analisar: uma posição aberta ou um valor guardado. */
export function hasPositions(assets: Asset[], portfolio: Portfolio): boolean {
  return portfolio.items.length > 0 || assets.some((asset) => assetService.getHolding(asset.operations).quantity > 0);
}
