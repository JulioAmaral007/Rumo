/** O resultado dos ativos de verdade (com proventos e vendas), contra o CDI, e o imposto de uma venda de tudo. */
import { daysBetweenDates } from "@/lib/month";
import { round2 } from "@/lib/utils";
import type { Asset, AssetClass, AssetSummary, DividendPayment } from "@/types/asset";
import type { CdiDay } from "@/types/cdi";
import type { AssetPerformance, TaxEstimate } from "@/types/portfolio-analysis";

import { getCdiFactor } from "./cdi.service";
import { getIncomeTaxRate } from "./investment.service";

/** Com menos dias que isto, anualizar o retorno multiplica um acaso: só o resultado em reais é mostrado. */
const MIN_DAYS_FOR_ANNUAL = 180;

const DAYS_PER_YEAR = 365;

export interface CashFlow {
  date: string;
  /** Negativo é dinheiro que saiu do bolso (compra); positivo, o que voltou (venda, provento, valor de hoje). */
  amount: number;
}

/** Todas as compras e vendas, dos ativos vendidos também. */
export function getCashFlows(assets: Asset[]): CashFlow[] {
  return assets.flatMap((asset) =>
    asset.operations.map((operation) => ({
      date: operation.date,
      amount: (operation.type === "buy" ? -1 : 1) * operation.quantity * operation.price,
    }))
  );
}

/** Um provento só com o mês (anotado à mão) entra no dia 15; um futuro não vem antes de hoje. */
function getPaymentDate(payment: DividendPayment, today: string): string {
  const date = payment.paymentDate ?? `${payment.month}-15`;
  return date > today ? today : date;
}

/** Os proventos já recebidos, no dia em que entraram. */
export function getReceivedDividends(payments: DividendPayment[], today: string): CashFlow[] {
  return payments
    .filter((payment) => !payment.upcoming && payment.month !== null)
    .map((payment) => ({ date: getPaymentDate(payment, today), amount: payment.amount }));
}

/** A taxa que zera o valor presente dos fluxos (XIRR), por bisseção. `null` sem entrada e saída, ou sem solução. */
function solveAnnualRate(flows: CashFlow[]): number | null {
  if (!flows.some((flow) => flow.amount < 0) || !flows.some((flow) => flow.amount > 0)) return null;
  const start = flows.map((flow) => flow.date).sort()[0];
  const npv = (rate: number) =>
    flows.reduce((sum, flow) => sum + flow.amount / (1 + rate) ** (daysBetweenDates(start, flow.date) / DAYS_PER_YEAR), 0);

  let low = -0.99;
  let high = 10;
  if (npv(low) * npv(high) > 0) return null;
  for (let step = 0; step < 200; step++) {
    const middle = (low + high) / 2;
    // O valor presente cai quando a taxa sobe.
    if (npv(middle) > 0) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/**
 * O resultado de todos os ativos, os vendidos também: o que vale hoje, mais o que as vendas e os proventos já trouxeram,
 * menos o que foi comprado. O CDI é o mesmo dinheiro com as mesmas datas, a 100% do CDI, bruto: responde se valeu a pena
 * ter ativos em vez de deixar no CDI. Com `cdiDays` (o Banco Central), cada dia rende a taxa que valeu nele; sem, a taxa
 * salva (`cdiRate`) vale para o período todo. Posição sem preço atual conta pelo custo (resultado zero).
 */
export function getPerformance(
  assets: Asset[],
  summary: AssetSummary,
  payments: DividendPayment[],
  cdiRate: number,
  today: string,
  cdiDays: CdiDay[] = []
): AssetPerformance {
  const factor = (date: string) => getCdiFactor(cdiDays, cdiRate, date, today);

  const operations = getCashFlows(assets);
  const received = getReceivedDividends(payments, today);

  const bought = operations.filter((flow) => flow.amount < 0).reduce((sum, flow) => sum - flow.amount, 0);
  const sold = operations.filter((flow) => flow.amount > 0).reduce((sum, flow) => sum + flow.amount, 0);
  const dividends = received.reduce((sum, flow) => sum + flow.amount, 0);
  const totalGain = summary.value + sold + dividends - bought;

  // Num CDI, cada compra rende desde o dia e cada venda tira o dinheiro, que então deixa de render.
  const cdiBalance = operations.reduce((sum, flow) => sum - flow.amount * factor(flow.date), 0);
  const cdiGain = cdiBalance - (bought - sold);

  const firstDate = operations.map((flow) => flow.date).sort()[0] ?? null;
  const days = firstDate === null ? 0 : Math.max(0, daysBetweenDates(firstDate, today));
  const annualReturn =
    days >= MIN_DAYS_FOR_ANNUAL
      ? solveAnnualRate([...operations, ...received, { date: today, amount: summary.value }])
      : null;
  // Ao lado do retorno anualizado vai o CDI do mesmo período; no prazo curto, a taxa salva.
  const annualCdi =
    firstDate !== null && days >= MIN_DAYS_FOR_ANNUAL ? factor(firstDate) ** (DAYS_PER_YEAR / days) - 1 : cdiRate / 100;

  return {
    bought: round2(bought),
    totalGain: round2(totalGain),
    dividends: round2(dividends),
    totalShare: bought > 0 ? totalGain / bought : 0,
    cdiGain: round2(cdiGain),
    difference: round2(totalGain - cdiGain),
    firstDate,
    days,
    annualReturn,
    annualCdi,
    usesOfficialCdi: cdiDays.length > 0,
  };
}

/**
 * As alíquotas de uma venda de tudo hoje, por classe. Estimativa, para conferir com a corretora: ignora a isenção de
 * vendas de até R$ 20 mil por mês em ações, a compensação de prejuízos, a isenção de cripto até R$ 35 mil por mês e as
 * taxas de custódia. O Tesouro segue a tabela regressiva, contada da primeira compra.
 */
const SALE_TAX_RATES: Record<Exclude<AssetClass, "treasury">, number> = {
  stock: 0.15,
  etf: 0.15,
  fii: 0.2,
  crypto: 0.15,
  international: 0.15,
};

/** O imposto sobre o lucro de cada posição com preço atual. Posição no prejuízo, ou sem preço, não paga nada. */
export function estimateSaleTax(summary: AssetSummary, today: string): TaxEstimate {
  const positions = summary.groups
    .flatMap((group) => group.positions)
    .filter((position) => position.priceSource !== "cost")
    .map((position) => {
      const { asset, gain } = position;
      const firstBuy = asset.operations
        .filter((operation) => operation.type === "buy")
        .map((operation) => operation.date)
        .sort()[0];
      const monthsHeld = firstBuy ? Math.floor(daysBetweenDates(firstBuy, today) / (DAYS_PER_YEAR / 12)) : 0;
      const rate = asset.assetClass === "treasury" ? getIncomeTaxRate(monthsHeld) : SALE_TAX_RATES[asset.assetClass];
      return { ticker: asset.ticker, assetClass: asset.assetClass, rate, gain, tax: gain > 0 ? round2(gain * rate) : 0 };
    });

  const total = round2(positions.reduce((sum, position) => sum + position.tax, 0));
  const pricedGain = round2(positions.reduce((sum, position) => sum + position.gain, 0));
  return {
    total,
    netGain: round2(pricedGain - total),
    positions: positions
      .filter((position) => position.tax > 0)
      .sort((a, b) => b.tax - a.tax)
      .map(({ ticker, assetClass, tax, rate }) => ({ ticker, assetClass, tax, rate })),
  };
}
