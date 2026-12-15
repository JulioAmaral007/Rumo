/**
 * Quanto é preciso ter investido para viver só da renda do patrimônio. A conta é a da regra dos 4%: o gasto do ano
 * dividido pela taxa que se pode tirar por ano sem gastar o principal (4% = 25 vezes o gasto anual). Tudo é calculado,
 * nada é guardado; as taxas são uma referência, não uma previsão.
 */
import { round2 } from "@/lib/utils";

/**
 * As taxas de retirada oferecidas, por ano e já descontadas da inflação. 4% é a regra clássica (vem de séries longas dos
 * Estados Unidos); 5% e 6% se apoiam no juro real alto do Tesouro IPCA+ no Brasil, mas dependem de ele se manter.
 */
export const WITHDRAWAL_RATES = [0.04, 0.05, 0.06] as const;
export type WithdrawalRate = (typeof WITHDRAWAL_RATES)[number];
export const DEFAULT_WITHDRAWAL_RATE: WithdrawalRate = 0.04;

export interface FinancialFreedomInput {
  /** O que se gasta todo mês e não acaba: os gastos fixos. */
  fixedMonthly: number;
  /** As parcelas do mês: acabam, então ficam fora da meta, mas a conta com elas é mostrada. */
  installmentMonthly: number;
  /** O patrimônio de hoje (ativos mais o guardado). */
  netWorth: number;
  rate: number;
}

export interface FinancialFreedom {
  rate: number;
  /** Quantos gastos anuais o patrimônio precisa ter (1 ÷ taxa). */
  multiple: number;
  /** O patrimônio que, na taxa escolhida, paga os gastos fixos. */
  target: number;
  /** O mesmo contando as parcelas de hoje; `null` sem parcelas. */
  targetWithInstallments: number | null;
  netWorth: number;
  /** O patrimônio de hoje contra a meta, de 0 em diante (1 = já chegou). */
  share: number;
  /** O que falta para a meta; 0 quando já chegou. */
  missing: number;
  /** O que o patrimônio de hoje pagaria por mês na taxa escolhida. */
  passiveMonthly: number;
}

/** `null` sem gastos fixos ou com uma taxa que não faz conta: não há meta a medir. */
export function getFinancialFreedom({
  fixedMonthly,
  installmentMonthly,
  netWorth,
  rate,
}: FinancialFreedomInput): FinancialFreedom | null {
  if (fixedMonthly <= 0 || rate <= 0) return null;

  const targetFor = (monthly: number) => round2((monthly * 12) / rate);
  const target = targetFor(fixedMonthly);
  const worth = Math.max(netWorth, 0);

  return {
    rate,
    multiple: 1 / rate,
    target,
    targetWithInstallments: installmentMonthly > 0 ? targetFor(fixedMonthly + installmentMonthly) : null,
    netWorth: worth,
    share: worth / target,
    missing: Math.max(round2(target - worth), 0),
    passiveMonthly: round2((worth * rate) / 12),
  };
}
