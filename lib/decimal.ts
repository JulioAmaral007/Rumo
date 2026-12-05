const decimalInput = /^\d+(\.\d+)?$/;

/** Lê "42,5" ou "42.5". Vazio é `null`; texto que não é número é `NaN`. */
export function parseDecimal(text: string): number | null {
  const normalized = text.trim().replace(",", ".");
  if (normalized === "") return null;
  return decimalInput.test(normalized) ? Number(normalized) : Number.NaN;
}

const plain = [1, 2].map(
  (digits) => new Intl.NumberFormat("pt-BR", { maximumFractionDigits: digits, useGrouping: false })
);

/** "42,5": o número como se digita num campo, sem separador de milhar. */
export function formatDecimal(value: number, maxDigits: 1 | 2 = 1): string {
  return plain[maxDigits - 1].format(value);
}
