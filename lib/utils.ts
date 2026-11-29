import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Criado uma vez só: montar um `Intl.NumberFormat` é caro, e a tela formata centenas de valores a cada desenho.
const currencyBRL = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
})

export function formatCurrencyBRL(value: number): string {
  return currencyBRL.format(value)
}

export function normalizeCurrencyDigits(value: string): string {
  return value.replace(/\D/g, "").replace(/^0+/, "")
}

export function parseCurrencyInput(value: string): number {
  const digits = normalizeCurrencyDigits(value)
  return digits ? Number(digits) / 100 : 0
}

export function round2(value: number): number {
  return Math.round(value * 100) / 100
}
