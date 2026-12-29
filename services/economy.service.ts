/** Contas com a inflação e o dólar do Banco Central. */
import { round2 } from "@/lib/utils";

/**
 * O que sobra do rendimento de um ano depois de repor o que a inflação tira do dinheiro guardado. Negativo: o dinheiro
 * rende, mas compra menos. `inflationRate` em % ao ano.
 */
export function getGainOverInflation(saved: number, netYield: number, inflationRate: number): number {
  return round2(netYield - saved * (inflationRate / 100));
}

/** Uma taxa ao ano sem a inflação (as duas em %), como fração: 13,65 com 5,5 → 0,077. */
export function getRealReturn(annualRate: number, inflationRate: number): number {
  return (1 + annualRate / 100) / (1 + inflationRate / 100) - 1;
}

/** Um preço em dólar no câmbio do dia, em reais. */
export function convertDollars(amount: number, dollarRate: number): number {
  return round2(amount * dollarRate);
}
