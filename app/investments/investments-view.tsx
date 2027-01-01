"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { usePageChrome, type PageChrome } from "@/components/layout/page-chrome";
import { Sheet } from "@/components/ui/sheet";
import { BOARD_CLASS, getBoardStyle, TOP_CARD_CLASS } from "@/lib/board";
import { currentMonthKey, monthName, todayDateValue } from "@/lib/month";
import { cn, formatCurrencyBRL, round2 } from "@/lib/utils";
import * as assetService from "@/services/asset.service";
import * as performanceService from "@/services/asset-performance.service";
import { getAssetResults } from "@/services/asset-result.service";
import { getDividendYears } from "@/services/dividend-history.service";
import { getRealReturn } from "@/services/economy.service";
import * as expenseService from "@/services/expense.service";
import * as incomeService from "@/services/income.service";
import * as investmentService from "@/services/investment.service";
import { getIslands } from "@/services/investment-map.service";
import * as overviewService from "@/services/overview.service";
import { getPayMonth } from "@/services/pay-cycle.service";
import { countWealthMonths } from "@/services/wealth-history.service";
import { getPortfolioFigures } from "@/services/portfolio-figures.service";
import { getFixedCosts, getFixedCostTotal, getReserveDeposit } from "@/services/reserve-expense.service";
import type { Asset, AssetSummary, ContributionSummary } from "@/types/asset";
import type { InflationReport } from "@/types/economy";
import type { Expense, Occurrence } from "@/types/expense";
import type { FreedomBill } from "@/services/financial-freedom.service";
import type { DividendsResult } from "@/types/market";
import type { MonthKey } from "@/types/month";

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
import { InvestmentsSkeleton } from "./investments-skeleton";
import { AssetForm, preloadInvestmentForms } from "./lazy-forms";
import { dividendsUrl, inflationUrl } from "./market-urls";
import type { WealthSnapshot } from "./purchase-preview";
import { ReserveSheet } from "./reserve-sheet";
import { useCdi } from "./use-cdi";
import { useRecordPrices } from "./use-price-history";
import { useMarketData } from "./use-market-data";
import { useQuotes } from "./use-quotes";
import { MapNote, WealthMap } from "./wealth-map";
import { WorkMoneyCard } from "./work-money-card";

/** As contas do mês como degraus do "Viver de renda": nome e quanto custam por mês. */
function toBills(occurrences: Occurrence[]): FreedomBill[] {
  return occurrences.map(({ expense, amount }) => ({ id: expense.id, name: expense.name, monthly: amount }));
}

const NO_ASSETS: Asset[] = [];
const NO_EXPENSES: Expense[] = [];
/** Os cards rolam por dentro sem mostrar a barra. */
const NO_SCROLLBAR = "[scrollbar-width:none]! [&::-webkit-scrollbar]:hidden!";

/** A partir de quantos meses seguidos com compra a frase menciona a sequência. */
const STREAK_TO_MENTION = 3;

/** O aporte do mês escolhido numa linha: o quanto se comprou, a sequência e a sobra das vendas. */
function describeContribution(month: MonthKey, isPast: boolean, contributions: ContributionSummary): string {
  const ofMonth = contributions.history[contributions.history.length - 1];
  const bought = ofMonth?.bought ?? 0;
  const sold = ofMonth?.sold ?? 0;
  const name = monthName(month);
  const soldText = sold > 0 ? ` Vendeu ${formatCurrencyBRL(sold)}.` : "";
  if (bought <= 0) return `Nenhuma compra de ativo em ${name}${isPast ? "" : " até agora"}.${soldText}`;
  const streak = contributions.streak >= STREAK_TO_MENTION ? ` São ${contributions.streak} meses seguidos com aporte.` : "";
  return `Em ${name} você aportou ${formatCurrencyBRL(bought)} em ativos.${soldText}${streak}`;
}

/** Sem preço atual, a ilha tem o tamanho do que custou. */
function describeAtCost({ atCost }: AssetSummary): string {
  if (atCost === 0) return "";
  return atCost === 1 ? " 1 ativo sem preço atual conta pelo preço médio." : ` ${atCost} ativos sem preço atual contam pelo preço médio.`;
}

export function InvestmentsView() {
  const [month, setMonth] = useSelectedMonth();
  const [isAddingAsset, setIsAddingAsset] = useState(false);
  // O painel de um ativo e o da reserva abrem do card da rosca, no mapa (e o do ativo, também da tabela).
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
    };
  }, [portfolio, month, currentMonth]);

  const market = useMemo(() => assetService.summarizeAssets(assets, quotes.bySymbol), [assets, quotes.bySymbol]);
  const payments = useMemo(
    () => assetService.getDividendPayments(assets, dividends.data?.events ?? [], today),
    [assets, dividends.data, today]
  );
  const results = useMemo(() => getAssetResults(market, payments), [market, payments]);
  const dividendYears = useMemo(() => getDividendYears(payments, today), [payments, today]);
  const dividendSummary = useMemo(() => assetService.summarizeDividends(payments, month), [payments, month]);
  const expenses = stored?.expenses ?? NO_EXPENSES;
  // A reserva de hoje: com os ativos, é o patrimônio todo.
  const savingsToday = data?.reserveToday.total ?? 0;
  // O patrimônio de hoje em pedaços, para o formulário de novo ativo mostrar o que a compra muda nele.
  const wealth = useMemo<WealthSnapshot>(
    () => ({
      classes: market.groups.map(({ assetClass, value }) => ({ assetClass, value })),
      savings: savingsToday,
    }),
    [market, savingsToday]
  );
  // Os gastos de hoje (mês do calendário) contra o patrimônio de hoje: o card "Viver de renda".
  const currentCosts = useMemo(() => expenseService.summarizeMonth(expenses, currentMonth), [expenses, currentMonth]);
  // Os fixos do mês escolhido: o que os proventos cobrem em "Proventos".
  const selectedCosts = useMemo(() => expenseService.summarizeMonth(expenses, month), [expenses, month]);
  const fixedBills = useMemo(() => toBills(getFixedCosts(currentCosts)), [currentCosts]);
  // A parcela que acaba neste mês não é um gasto a sustentar: fica fora da meta e da escada.
  const installmentBills = useMemo(
    () => toBills(expenseService.getContinuingInstallments(currentCosts)),
    [currentCosts]
  );
  const installmentMonthly = round2(installmentBills.reduce((sum, bill) => sum + bill.monthly, 0));
  const singleAverage = useMemo(() => expenseService.averageSingleTotal(expenses, currentMonth), [expenses, currentMonth]);
  // O ritmo de aporte do card "Viver de renda": a média de compras de ativos nos últimos 12 meses mais o que vai todo mês
  // para a reserva, que também é patrimônio.
  const reserveDeposit = getReserveDeposit(currentCosts);
  const monthlyContribution = useMemo(
    () => round2(assetService.summarizeContributions(assets, currentMonth).average + reserveDeposit),
    [assets, currentMonth, reserveDeposit]
  );
  // O aporte do mês escolhido, para a frase do patrimônio (o rendimento do mês fica no card escuro).
  const contributions = useMemo(() => assetService.summarizeContributions(assets, month), [assets, month]);
  const priceHistory = stored?.priceHistory ?? null;
  // Sem ativo a cotar (só exterior), os preços digitados já bastam.
  useRecordPrices(priceHistory, market, today, quotes.isSettled);
  const tax = useMemo(() => performanceService.estimateSaleTax(market, today), [market, today]);
  // Até o mês escolhido, mas nunca além do de hoje: o futuro seria só a reserva rendendo.
  const wealthEnd = month < currentMonth ? month : currentMonth;
  const hasHistory = useMemo(
    () => portfolio !== null && countWealthMonths(assets, portfolio, wealthEnd) > 0,
    [assets, portfolio, wealthEnd]
  );
  const cdiRate = portfolio?.cdiRate ?? 0;
  const figures = useMemo(
    () => getPortfolioFigures({ assets, summary: market, savings: savingsToday, payments, cdiRate, today }),
    [assets, market, savingsToday, payments, cdiRate, today]
  );

  const islands = useMemo(() => getIslands(market, savingsToday), [market, savingsToday]);
  const income = stored?.income;
  // Quantos meses a reserva guarda: a mesma base do card "Reserva" do painel (as contas do ciclo de pagamento de hoje).
  const monthlyCost = useMemo(() => {
    if (!portfolio || !income) return 0;
    const costs = expenseService.summarizeMonth(expenses, getPayMonth(today, income.payCycle));
    return overviewService.getReserve(portfolio, assets, costs, currentMonth).commitmentMonthly;
  }, [portfolio, income, expenses, assets, today, currentMonth]);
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
  const closeAssetForm = useCallback(() => setIsAddingAsset(false), []);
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
  const isLoadingDividends = dividends.isLoading && dividends.data === null;
  // Os cards que existem agora: a disposição de cada tamanho de tela se refaz sem os que faltam. O mapa entra no primeiro
  // desenho; os cards, só depois dele.
  const present = new Set<string>();
  if (showRest) {
    if (hasAny || market.closed.length > 0) present.add("assets");
    if (hasAny) present.add("work");
    if (hasHistory) present.add("growth");
    present.add("freedom");
  }
  const reference = latestQuoteReference(market);
  const usage = quotes.status.exchange?.usage ?? null;

  return (
    <>
      <WealthMap
        heading={
          <InvestmentsHeader
            month={month}
            currentMonth={currentMonth}
            onMonthChange={setMonth}
            reference={reference}
            usage={usage}
            isLoadingQuotes={isLoadingQuotes}
          />
        }
        islands={islands}
        assets={market}
        savings={savingsToday}
        reserveYield={data.reserveToday.monthYield}
        figures={figures}
        monthlyCost={monthlyCost}
        isLoadingPrices={isLoadingQuotes}
        isLoadingDividends={isLoadingDividends}
        onOpenAsset={setOpenAssetId}
        onOpenReserve={openReserve}
        onAdd={openAssetForm}
      />
      {islands.length > 0 && (
        <MapNote>
          {hasAssets && describeContribution(month, month < currentMonth, contributions)}
          {describeAtCost(market)}
        </MapNote>
      )}

      {/* A mesma prancha do painel: uma disposição por tamanho de tela, cada card só diz o nome da sua área. */}
      <div className={BOARD_CLASS} style={getBoardStyle(INVESTMENTS_BOARD, present)}>
        {showRest && (
          <>
            {hasHistory && (
              <GrowthCard assets={assets} portfolio={stored.portfolio} end={wealthEnd} className="min-w-0 [grid-area:growth]" />
            )}
            {hasAny && (
              <WorkMoneyCard
                work={work}
                workDays={incomeService.countWorkDays(month, stored.income)}
                income={stored.income}
                summary={dividendSummary}
                dividendYears={dividendYears}
                fixedMonthly={getFixedCostTotal(selectedCosts)}
                assets={assets}
                status={dividendsStatus}
                className={cn("relative min-w-0 [grid-area:work]", TOP_CARD_CLASS, NO_SCROLLBAR)}
              />
            )}
            {(hasAny || market.closed.length > 0) && (
              <AssetsCard
                summary={market}
                results={results}
                savings={savingsToday}
                tax={tax}
                quotes={quotes.status}
                isLoadingDividends={isLoadingDividends}
                onOpen={setOpenAssetId}
                onAdd={openAssetForm}
                className={cn("relative min-w-0 [grid-area:assets]", TOP_CARD_CLASS, NO_SCROLLBAR)}
              />
            )}
            {/* Gastos do painel contra o patrimônio de hoje: a conta é local, sem brapi além das cotações já pedidas. */}
            <FreedomCard
              month={currentMonth}
              fixedMonthly={getFixedCostTotal(currentCosts)}
              installmentMonthly={installmentMonthly}
              fixedBills={fixedBills}
              installmentBills={installmentBills}
              singleAverage={singleAverage}
              monthlyContribution={monthlyContribution}
              reserveDeposit={reserveDeposit}
              cdiRealReturn={inflation ? getRealReturn(data.rates.cdiRate, inflation.annualRate) : null}
              netWorth={figures.netWorth}
              className="min-w-0 [grid-area:freedom]"
            />
          </>
        )}
      </div>

      {openAssetId && (
        <AssetSheet assetId={openAssetId} summary={market} results={isLoadingDividends ? null : results} onClose={() => setOpenAssetId(null)} />
      )}
      {isReserveOpen && <ReserveSheet reserve={data.reserveToday} onClose={() => setIsReserveOpen(false)} />}

      {isAddingAsset && (
        <Sheet
          variant="modal"
          title="Novo ativo"
          subtitle="Registre uma compra na sua carteira"
          onClose={closeAssetForm}
        >
          <AssetForm month={currentMonth} wealth={wealth} onClose={closeAssetForm} />
        </Sheet>
      )}
    </>
  );
}
