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

/** Arredonda para cima, ao centavo; o 1e-6 evita subir um centavo por erro de ponto flutuante. */
export function ceilCents(value: number): number {
  return Math.ceil(value * 100 - 1e-6) / 100
}

/** Arredonda para cima, de 100 em 100 (2914,97 vira 3000); o 1e-6 evita subir 100 por erro de ponto flutuante. */
export function ceilToHundred(value: number): number {
  return Math.ceil(value / 100 - 1e-6) * 100
}

/** Os pesos de anilha e de pino vão de meio em meio quilo. */
export function roundToHalf(value: number): number {
  return Math.round(value * 2) / 2
}

export function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}
