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
  /** O gasto mensal que o rendimento deve pagar (conforme o nível escolhido). */
  monthly: number;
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
  netWorth: number;
  /** O patrimônio de hoje contra a meta, de 0 em diante (1 = já chegou). */
  share: number;
  /** O que falta para a meta; 0 quando já chegou. */
  missing: number;
  /** O que o patrimônio de hoje pagaria por mês na taxa escolhida. */
  passiveMonthly: number;
}

/** `null` sem gastos fixos ou com uma taxa que não faz conta: não há meta a medir. */
export function getFinancialFreedom({ monthly, netWorth, rate }: FinancialFreedomInput): FinancialFreedom | null {
  if (monthly <= 0 || rate <= 0) return null;

  const target = round2((monthly * 12) / rate);
  const worth = Math.max(netWorth, 0);

  return {
    rate,
    multiple: 1 / rate,
    target,
    netWorth: worth,
    share: worth / target,
    missing: Math.max(round2(target - worth), 0),
    passiveMonthly: round2((worth * rate) / 12),
  };
}

/**
 * O padrão de vida que a meta cobre: só os fixos (o mínimo que se repete), os fixos com as parcelas de hoje, ou o
 * padrão atual, que soma também o gasto médio com avulsos.
 */
export type FreedomLevel = "fixed" | "installments" | "usual";

export interface FreedomLevelOption {
  level: FreedomLevel;
  label: string;
  monthly: number;
}

/** Só os níveis que mudam a conta: sem parcelas ou sem avulsos, o nível seguinte seria igual ao anterior. */
export function getFreedomLevels(input: {
  fixedMonthly: number;
  installmentMonthly: number;
  singleAverage: number;
}): FreedomLevelOption[] {
  const { fixedMonthly, installmentMonthly, singleAverage } = input;
  const options: FreedomLevelOption[] = [{ level: "fixed", label: "Fixos", monthly: round2(fixedMonthly) }];
  if (installmentMonthly > 0) {
    options.push({ level: "installments", label: "Com parcelas", monthly: round2(fixedMonthly + installmentMonthly) });
  }
  if (singleAverage > 0) {
    options.push({
      level: "usual",
      label: "Padrão atual",
      monthly: round2(fixedMonthly + installmentMonthly + singleAverage),
    });
  }
  return options;
}

/** Os retornos reais anuais oferecidos (acima da inflação): referências, não previsões. */
export const REAL_RETURNS = [0.03, 0.05, 0.07] as const;
export type RealReturn = (typeof REAL_RETURNS)[number];
export const DEFAULT_REAL_RETURN: RealReturn = 0.05;

/** Além disto a estimativa deixa de dizer algo útil: o card diz "mais de 80 anos". */
export const MAX_YEARS_TO_GOAL = 80;

export type TimeToGoal =
  | { kind: "reached" }
  | { kind: "months"; months: number }
  | { kind: "too-long" }
  /** Sem patrimônio e sem aporte: a conta não sai do zero. */
  | { kind: "no-input" };

/**
 * Em quantos meses o patrimônio chega à meta aportando `monthlyContribution` todo mês, com retorno real anual
 * `realReturn`. Tudo em reais de hoje (retorno já descontada a inflação), então a meta não precisa ser corrigida.
 * Resolve `NW·g^n + C·(g^n − 1)/r = alvo` para n, com g = 1 + r a taxa mensal equivalente.
 */
export function getTimeToGoal(input: {
  netWorth: number;
  target: number;
  monthlyContribution: number;
  realReturn: number;
}): TimeToGoal {
  const { target, realReturn } = input;
  const netWorth = Math.max(input.netWorth, 0);
  const contribution = Math.max(input.monthlyContribution, 0);

  if (netWorth >= target) return { kind: "reached" };
  if (netWorth <= 0 && contribution <= 0) return { kind: "no-input" };

  const monthlyRate = Math.pow(1 + realReturn, 1 / 12) - 1;
  const months =
    monthlyRate > 0
      ? Math.log((target * monthlyRate + contribution) / (netWorth * monthlyRate + contribution)) /
        Math.log(1 + monthlyRate)
      : (target - netWorth) / contribution;

  if (!Number.isFinite(months) || months > MAX_YEARS_TO_GOAL * 12) return { kind: "too-long" };
  return { kind: "months", months: Math.ceil(months) };
}
