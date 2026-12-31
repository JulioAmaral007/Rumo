/**
 * O que a exportação e a análise com IA dividem: as cotações e os proventos pelos mesmos endereços da tela de
 * investimentos (o cache da brapi vale, nada de consulta extra) e o prompt montado com a carteira de hoje.
 */
import { currentMonthKey, todayDateValue } from "@/lib/month";
import * as performanceService from "@/services/asset-performance.service";
import * as assetService from "@/services/asset.service";
import * as expenseService from "@/services/expense.service";
import * as analysisService from "@/services/investment-analysis.service";
import * as investmentService from "@/services/investment.service";
import { getMonthSurplusPlan } from "@/services/month-surplus.service";
import * as overviewService from "@/services/overview.service";
import { getPayMonth } from "@/services/pay-cycle.service";
import type { Asset } from "@/types/asset";
import type { CdiHistory } from "@/types/cdi";
import type { Expense } from "@/types/expense";
import type { Income } from "@/types/income";
import type { Portfolio } from "@/types/investment";
import type { DividendsResult, PricesResult, Quote, QuotesResult } from "@/types/market";
import type { MonthKey } from "@/types/month";

import { describeAssetClass, latestQuoteReference } from "../investments/asset-format";
import { cdiUrl, dividendsUrl, pricesUrl, quotesUrl } from "../investments/market-urls";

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
  const [exchange, prices] = await Promise.all([
    fetchJson<QuotesResult>(quotesUrl(assets)),
    fetchJson<PricesResult>(pricesUrl(assets)),
  ]);
  return [...(exchange?.quotes ?? []), ...(prices?.quotes ?? [])];
}

async function fetchMarket(assets: Asset[], today: string) {
  const [quotes, dividends, cdi] = await Promise.all([
    fetchQuotes(assets),
    fetchJson<DividendsResult>(dividendsUrl(assets)),
    fetchJson<CdiHistory>(cdiUrl(assets, today)),
  ]);
  return { quotes, events: dividends?.events ?? [], cdiDays: cdi?.days ?? [] };
}

export interface PromptData {
  assets: Asset[];
  portfolio: Portfolio;
  expenses: Expense[];
  income: Income;
  /** Horizonte e tolerância a perdas, como a pessoa escreveu; vazio deixa a linha para preencher. */
  horizon?: string;
}

/** O prompt com a carteira de hoje. */
export async function buildPrompt({ assets, portfolio, expenses, income, horizon }: PromptData): Promise<string> {
  const today = todayDateValue();
  const month = currentMonthKey(today);
  const { quotes, events, cdiDays } = await fetchMarket(assets, today);
  const summary = assetService.summarizeAssets(assets, new Map(quotes.map((quote) => [quote.symbol, quote])));
  const reserve = investmentService.summarizePortfolio(portfolio, month);
  const payments = assetService.getDividendPayments(assets, events, today);
  const reserveFor = (costsMonth: MonthKey) =>
    overviewService.getReserve(portfolio, assets, expenseService.summarizeMonth(expenses, costsMonth), month);
  // A cobertura é a do card "Reserva" do painel (gastos do ciclo de hoje); a sobra é a do mês do calendário, com os gastos dele.
  const coverage = reserveFor(getPayMonth(today, income.payCycle));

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
    performance: performanceService.getPerformance(assets, summary, payments, portfolio.cdiRate, today, cdiDays),
    tax: performanceService.estimateSaleTax(summary, today),
    quotesReference: latestQuoteReference(summary),
    describeClass: describeAssetClass,
    surplus: getMonthSurplusPlan({ income, expenses, reserve: reserveFor(month), month, today }),
    horizon,
  });
}

/** Há o que analisar: uma posição aberta ou um valor guardado. */
export function hasPositions(assets: Asset[], portfolio: Portfolio): boolean {
  return portfolio.items.length > 0 || assets.some((asset) => assetService.getHolding(asset.operations).quantity > 0);
}
