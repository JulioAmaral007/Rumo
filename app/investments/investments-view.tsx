"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { usePageChrome, type PageChrome } from "@/components/layout/page-chrome";
import { Sheet } from "@/components/ui/sheet";
import { BOARD_CLASS, getBoardStyle, TOP_CARD_CLASS } from "@/lib/board";
import { currentMonthKey, todayDateValue } from "@/lib/month";
import { cn, round2 } from "@/lib/utils";
import * as assetService from "@/services/asset.service";
import * as performanceService from "@/services/asset-performance.service";
import { getRealReturn } from "@/services/economy.service";
import * as expenseService from "@/services/expense.service";
import * as incomeService from "@/services/income.service";
import * as investmentService from "@/services/investment.service";
import { getMonthSurplusPlan } from "@/services/month-surplus.service";
import * as overviewService from "@/services/overview.service";
import * as suggestionService from "@/services/suggestion.service";
import * as wealthService from "@/services/wealth-history.service";
import type { Asset } from "@/types/asset";
import type { InflationReport } from "@/types/economy";
import type { Expense, Occurrence } from "@/types/expense";
import type { FreedomBill } from "@/services/financial-freedom.service";
import type { DividendsResult } from "@/types/market";

import { DataError } from "../_dashboard/data-status";
import { useAfterFirstPaint } from "../_dashboard/use-after-first-paint";
import { useSelectedMonth } from "../_dashboard/use-selected-month";
import { useStoredData } from "../_dashboard/use-stored-data";
import { AssetSheet } from "./asset-sheet";
import { latestQuoteReference } from "./asset-format";
import { AssetsCard } from "./assets-card";
import { INVESTMENTS_BOARD } from "./board-layout";
import { FreedomCard } from "./freedom-card";
import { GrowthCard } from "./growth-card";
import { InvestmentsHeader } from "./investments-header";
import { InvestmentsHero } from "./investments-hero";
import { InvestmentsSkeleton } from "./investments-skeleton";
import { AssetForm, preloadInvestmentForms } from "./lazy-forms";
import { LimitsCard } from "./limits-card";
import { dividendsUrl, inflationUrl } from "./market-urls";
import { NextContributionCard } from "./next-contribution-card";
import type { WealthSnapshot } from "./purchase-preview";
import { ReserveSheet } from "./reserve-sheet";
import { useCdi } from "./use-cdi";
import { useRecordPrices } from "./use-price-history";
import { useMarketData } from "./use-market-data";
import { useQuotes } from "./use-quotes";
import { WorkMoneyCard } from "./work-money-card";

/** Quantos meses a reserva e a evolução olham. */
const PROJECTION_MONTHS = 12;

/** As contas do mês como degraus do "Viver de renda": nome e quanto custam por mês. */
function toBills(occurrences: Occurrence[]): FreedomBill[] {
  return occurrences.map(({ expense, amount }) => ({ id: expense.id, name: expense.name, monthly: amount }));
}

const NO_ASSETS: Asset[] = [];
const NO_EXPENSES: Expense[] = [];


export function InvestmentsView() {
  const [month, setMonth] = useSelectedMonth();
  const [isAddingAsset, setIsAddingAsset] = useState(false);
  // O painel de um ativo e o da reserva abrem do mapa do patrimônio (e o do ativo, também da tabela).
  const [openAssetId, setOpenAssetId] = useState<string | null>(null);
  const [isReserveOpen, setIsReserveOpen] = useState(false);
  const state = useStoredData();
  const today = todayDateValue();
  const currentMonth = currentMonthKey(today);
  const stored = state.status === "ready" ? state : null;
  const assets = stored?.assets ?? NO_ASSETS;
  const quotes = useQuotes(assets);
  const dividends = useMarketData<DividendsResult>(dividendsUrl(assets));
  // As colunas de baixo entram depois que o topo já está na tela.
  const showRest = useAfterFirstPaint(stored !== null);
  // Com o resto já na tela, baixa o código dos formulários: o painel abre sem espera.
  useEffect(() => {
    if (showRest) preloadInvestmentForms();
  }, [showRest]);

  const portfolio = stored?.portfolio ?? null;
  // Mantém a taxa salva em dia com a do Banco Central.
  useCdi(assets, portfolio);
  const inflationReport = useMarketData<InflationReport>(portfolio ? inflationUrl(assets, today) : null);
  const inflation = inflationReport.data?.annual ?? null;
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

  const market = useMemo(() => assetService.summarizeAssets(assets, quotes.bySymbol), [assets, quotes.bySymbol]);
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
  // A pesquisa mensal de sugestões, importada em Configurações.
  const suggestions = stored?.suggestions;
  // Os combos do card "Próximo aporte" são sobre o aporte de agora: a pesquisa do mês do calendário, não a do mês na tela.
  const studyToday = useMemo(() => {
    const picked = suggestions ? suggestionService.pickBatch(suggestions, currentMonth) : null;
    if (!picked) return null;
    const groups = suggestionService.rankSuggestions(picked.batch, suggestionService.getOwnedTickers(assets));
    return { groups, researchedAt: picked.batch.researchedAt };
  }, [suggestions, currentMonth, assets]);
  const outdatedPrices = useMemo(() => assetService.getOutdatedPrices(market, today), [market, today]);
  const priceHistory = stored?.priceHistory ?? null;
  // Sem ativo a cotar (só exterior), os preços digitados já bastam.
  useRecordPrices(priceHistory, market, today, quotes.isSettled);
  const tax = useMemo(() => performanceService.estimateSaleTax(market, today), [market, today]);
  // Até o mês escolhido, mas nunca além do de hoje: o futuro seria só a reserva rendendo.
  const wealthEnd = month < currentMonth ? month : currentMonth;
  const wealthHistory = useMemo(
    () =>
      portfolio
        ? wealthService.trimWealthHistory(wealthService.getWealthHistory(assets, portfolio, wealthEnd, PROJECTION_MONTHS))
        : [],
    [assets, portfolio, wealthEnd]
  );
  const wealthGrowth = useMemo(() => wealthService.getWealthGrowth(wealthHistory), [wealthHistory]);

  const invested = data?.invested ?? null;
  const work = useMemo(
    () =>
      income && invested
        ? investmentService.getWorkEquivalent(
            { netYield: invested.netMonthYield, dividends: dividendSummary.received + dividendSummary.upcoming },
            income
          )
        : null,
    [income, invested, dividendSummary]
  );
  const dividendsStatus = useMemo(
    () => ({ result: dividends.data, isLoading: dividends.isLoading, failed: dividends.failed, onReload: dividends.reload }),
    [dividends.data, dividends.isLoading, dividends.failed, dividends.reload]
  );
  const openReserve = useCallback(() => setIsReserveOpen(true), []);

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

  if (!stored || !data || !work) {
    return state.status === "error" ? <DataError /> : <InvestmentsSkeleton />;
  }

  const isLoadingQuotes = quotes.isFirstLoad;
  const showNext = hasAny && (limits.length > 0 || (investBudget ?? 0) > 0);
  // Os cards que existem agora: a disposição de cada tamanho de tela se refaz sem os que faltam. O topo (patrimônio,
  // próximo aporte) entra no primeiro desenho; o que vem depois, só depois dele.
  const present = new Set(["head", "hero"]);
  if (showNext) present.add("next");
  if (showRest) {
    if (hasAny) present.add("work");
    if (wealthHistory.length > 0) present.add("growth");
    if (hasAny || market.closed.length > 0) present.add("assets");
    if (hasAssets && limits.length > 0) present.add("limits");
    present.add("freedom");
  }
  const netWorth = round2(market.value + savingsToday);

  return (
    <>
      {/* A mesma prancha do painel: uma disposição por tamanho de tela, cada card só diz o nome da sua área. */}
      <div className={BOARD_CLASS} style={getBoardStyle(INVESTMENTS_BOARD, present)}>
        <InvestmentsHeader
          month={month}
          currentMonth={currentMonth}
          onMonthChange={setMonth}
          reference={latestQuoteReference(market)}
          usage={quotes.status.exchange?.usage ?? null}
          isLoadingQuotes={isLoadingQuotes}
          className="min-w-0 [grid-area:head]"
        />
        <InvestmentsHero
          month={month}
          currentMonth={currentMonth}
          assets={market}
          reserve={data.reserveToday}
          reserveProjection={data.reserveProjection}
          inflation={inflation}
          contributions={contributions}
          onOpenAsset={setOpenAssetId}
          onOpenReserve={openReserve}
          onAdd={openAssetForm}
          className={cn("min-w-0 [grid-area:hero]", TOP_CARD_CLASS)}
        />
        {showNext && (
          <NextContributionCard
            checks={limits}
            reserveCheck={reserveCheck}
            budget={investBudget}
            month={currentMonth}
            netWorth={netWorth}
            averageContribution={monthlyContribution}
            study={studyToday}
            summary={market}
            savings={savingsToday}
            onAdd={openAssetForm}
            className={cn("min-w-0 [grid-area:next]", TOP_CARD_CLASS)}
          />
        )}

        {showRest && (
          <>
            {hasAssets && limits.length > 0 && (
              <LimitsCard
                checks={limits}
                reserveCheck={reserveCheck}
                outdated={outdatedPrices}
                isLoadingQuotes={isLoadingQuotes}
                className="min-w-0 [grid-area:limits]"
              />
            )}
            {hasAny && (
              <WorkMoneyCard
                work={work}
                workDays={incomeService.countWorkDays(month, stored.income)}
                income={stored.income}
                summary={dividendSummary}
                fixedMonthly={selectedCosts.fixedTotal}
                assets={assets}
                status={dividendsStatus}
                className="min-w-0 [grid-area:work]"
              />
            )}
            {wealthHistory.length > 0 && (
              <GrowthCard history={wealthHistory} growth={wealthGrowth} className="min-w-0 [grid-area:growth]" />
            )}
            {(hasAny || market.closed.length > 0) && (
              <AssetsCard
                summary={market}
                savings={savingsToday}
                tax={tax}
                quotes={quotes.status}
                onOpen={setOpenAssetId}
                onAdd={openAssetForm}
                className="min-w-0 [grid-area:assets]"
              />
            )}
            {/* Gastos do painel contra o patrimônio de hoje: a conta é local, sem brapi além das cotações já pedidas. */}
            <FreedomCard
              month={currentMonth}
              fixedMonthly={currentCosts.fixedTotal}
              installmentMonthly={installmentMonthly}
              fixedBills={fixedBills}
              installmentBills={installmentBills}
              singleAverage={singleAverage}
              monthlyContribution={monthlyContribution}
              cdiRealReturn={inflation ? getRealReturn(data.rates.cdiRate, inflation.annualRate) : null}
              netWorth={netWorth}
              className="min-w-0 [grid-area:freedom]"
            />
          </>
        )}
      </div>

      {openAssetId && <AssetSheet assetId={openAssetId} summary={market} onClose={() => setOpenAssetId(null)} />}
      {isReserveOpen && <ReserveSheet reserve={data.reserveToday} onClose={() => setIsReserveOpen(false)} />}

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
