import { formatCurrencyBRL } from "@/lib/utils";

/** O que marcar (ou desmarcar) a Reserva fez com o dinheiro guardado. */
export function describeDeposit(amount: number): string {
  const value = formatCurrencyBRL(Math.abs(amount));
  return amount > 0 ? `${value} somados ao saldo da reserva.` : `${value} tirados do saldo da reserva.`;
}
