/** Valores guardados que rendem um percentual do CDI. Tudo aqui é estimativa, com a taxa atual. */
import { monthsBetween, shiftMonth } from "@/lib/month";
import { round2 } from "@/lib/utils";
import * as investmentRepository from "@/repositories/investment.repository";
import type { InvestmentInput, YieldSettingsInput } from "@/schemas/investment.schema";
import type { Income } from "@/types/income";
import type {
  Investment,
  Portfolio,
  PortfolioSummary,
  Position,
  SavingsChange,
  WorkEquivalent,
  YieldPoint,
} from "@/types/investment";
import type { MonthKey } from "@/types/month";

import { isReserveName } from "./reserve-expense.service";

/** O CDI é anunciado ao ano, em dias úteis; um mês tem 21 deles em média. */
const BUSINESS_DAYS_PER_YEAR = 252;
const BUSINESS_DAYS_PER_MONTH = BUSINESS_DAYS_PER_YEAR / 12;

type Rates = Pick<Portfolio, "cdiRate" | "cdiPercent">;

/** O percentual do CDI se aplica à taxa de cada dia útil, que então se acumula. */
export function getMonthlyRate({ cdiRate, cdiPercent }: Rates): number {
  const daily = (1 + cdiRate / 100) ** (1 / BUSINESS_DAYS_PER_YEAR) - 1;
  return (1 + daily * (cdiPercent / 100)) ** BUSINESS_DAYS_PER_MONTH - 1;
}

/** Tabela regressiva do imposto de renda, pelos meses completos com o dinheiro aplicado. */
export function getIncomeTaxRate(monthsHeld: number): number {
  if (monthsHeld < 6) return 0.225;
  if (monthsHeld < 12) return 0.2;
  if (monthsHeld < 24) return 0.175;
  return 0.15;
}

/** A mesma tabela pelos dias corridos, como na lei: até 180, até 360, até 720 e acima. Para quando se sabe a data. */
export function getIncomeTaxRateByDays(daysHeld: number): number {
  if (daysHeld <= 180) return 0.225;
  if (daysHeld <= 360) return 0.2;
  if (daysHeld <= 720) return 0.175;
  return 0.15;
}

function getFirstMonth(investment: Investment): MonthKey {
  return Object.keys(investment.balances).sort()[0];
}

/** O valor no mês: o último informado até ali, rendendo desde então. `null` antes do primeiro. */
function getPosition(investment: Investment, month: MonthKey, rate: number) {
  const baseline = Object.keys(investment.balances)
    .filter((key) => key <= month)
    .sort()
    .at(-1);
  if (!baseline) return null;

  const balance = investment.balances[baseline] * (1 + rate) ** monthsBetween(baseline, month);
  const monthYield = balance * rate;
  // O próprio mês conta como um mês aplicado, mas o prazo do imposto só fecha depois dele.
  const taxRate = getIncomeTaxRate(monthsBetween(getFirstMonth(investment), month) + 1);
  return { balance, monthYield, taxRate };
}

export function summarizePortfolio(portfolio: Portfolio, month: MonthKey): PortfolioSummary {
  const rate = getMonthlyRate(portfolio);
  const positions: Position[] = [];
  let netMonthYield = 0;

  for (const investment of portfolio.items) {
    const position = getPosition(investment, month, rate);
    if (!position) continue;
    positions.push({ investment, balance: round2(position.balance), monthYield: round2(position.monthYield) });
    netMonthYield += position.monthYield * (1 - position.taxRate);
  }

  const sum = (read: (position: Position) => number) =>
    round2(positions.reduce((total, position) => total + read(position), 0));

  return {
    month,
    positions: positions.sort((a, b) => b.balance - a.balance),
    total: sum((position) => position.balance),
    monthYield: sum((position) => position.monthYield),
    netMonthYield: round2(netMonthYield),
    firstMonth: portfolio.items.map(getFirstMonth).sort()[0] ?? null,
  };
}

/** De `from` em diante, o rendimento somado mês a mês. */
export function getProjection(portfolio: Portfolio, from: MonthKey, count: number): YieldPoint[] {
  const rate = getMonthlyRate(portfolio);
  const yields = new Map<string, number>();

  return Array.from({ length: count }, (_, index) => {
    const month = shiftMonth(from, index);
    let accumulatedYield = 0;
    let netAccumulatedYield = 0;
    let total = 0;

    for (const investment of portfolio.items) {
      const position = getPosition(investment, month, rate);
      if (!position) continue;
      const accumulated = (yields.get(investment.id) ?? 0) + position.monthYield;
      yields.set(investment.id, accumulated);
      accumulatedYield += accumulated;
      netAccumulatedYield += accumulated * (1 - position.taxRate);
      total += position.balance + position.monthYield;
    }

    return {
      month,
      accumulatedYield: round2(accumulatedYield),
      netAccumulatedYield: round2(netAccumulatedYield),
      total: round2(total),
    };
  });
}

/**
 * O que o dinheiro rende num mês medido no trabalho da pessoa: quantas horas (e dias de jornada) ela precisaria
 * trabalhar para ganhar o mesmo.
 */
export function getWorkEquivalent(
  amounts: { netYield: number; dividends: number },
  { hourlyRate, hoursPerDay }: Pick<Income, "hourlyRate" | "hoursPerDay">
): WorkEquivalent {
  const dayValue = hourlyRate * hoursPerDay;
  const measure = (amount: number) => ({
    amount: round2(amount),
    minutes: hourlyRate > 0 ? Math.round((amount / hourlyRate) * 60) : 0,
    days: dayValue > 0 ? amount / dayValue : 0,
  });

  return {
    ...measure(amounts.netYield + amounts.dividends),
    netYield: measure(amounts.netYield),
    dividends: measure(amounts.dividends),
  };
}

/**
 * O guardado depois de um depósito no mês (ou, negativo, de desfazê-lo): soma sobre a estimativa do mês e sobre os valores
 * já informados para depois dele, que senão apagariam o depósito. Vai para o item chamado "Reserva" ou, sem ele, para o
 * primeiro; sem nenhum, o depósito cria um. `null` quando não há o que desfazer.
 */
export function getDepositChange(portfolio: Portfolio, amount: number, month: MonthKey): SavingsChange | null {
  const previous = portfolio.items.find((item) => isReserveName(item.name)) ?? portfolio.items[0] ?? null;
  if (!previous) {
    if (amount <= 0) return null;
    return { previous, next: { id: crypto.randomUUID(), name: "Reserva", balances: { [month]: amount } } };
  }

  const add = (value: number) => Math.max(0, round2(value + amount));
  const current = getPosition(previous, month, getMonthlyRate(portfolio))?.balance ?? 0;
  const balances = { ...previous.balances, [month]: add(current) };
  for (const [key, value] of Object.entries(previous.balances)) {
    if (key > month) balances[key] = add(value);
  }
  return { previous, next: { ...previous, balances } };
}

function findInvestment(id: string): Investment {
  const investment = investmentRepository.readPortfolio().items.find((item) => item.id === id);
  if (!investment) throw new Error("Valor não encontrado");
  return investment;
}

export async function createInvestment({ month, name, amount }: InvestmentInput): Promise<void> {
  await investmentRepository.saveInvestment({ id: crypto.randomUUID(), name, balances: { [month]: amount } });
}

/**
 * Um valor diferente do estimado passa a valer do mês informado em diante; os meses anteriores não mudam.
 * Salvar sem mexer no valor não troca a estimativa por um número informado.
 */
export async function editInvestment(id: string, { month, name, amount }: InvestmentInput): Promise<void> {
  const rate = getMonthlyRate(investmentRepository.readPortfolio());
  const item = findInvestment(id);
  const position = getPosition(item, month, rate);
  const unchanged = position !== null && round2(position.balance) === amount;
  const balances = unchanged ? item.balances : { ...item.balances, [month]: amount };
  await investmentRepository.saveInvestment({ ...item, name, balances });
}

/** Apaga de todos os meses e devolve o registro, para o "Desfazer". */
export async function deleteInvestment(id: string): Promise<Investment> {
  const removed = findInvestment(id);
  await investmentRepository.deleteInvestment(id);
  return removed;
}

export async function restoreInvestment(investment: Investment): Promise<void> {
  await investmentRepository.saveInvestment(investment);
}

export async function setYieldSettings(settings: YieldSettingsInput): Promise<void> {
  await investmentRepository.saveYieldSettings(settings);
}
