const decimalInput = /^\d+(\.\d+)?$/;

/** Lê "42,5" ou "42.5". Vazio é `null`; texto que não é número é `NaN`. */
export function parseDecimal(text: string): number | null {
  const normalized = text.trim().replace(",", ".");
  if (normalized === "") return null;
  return decimalInput.test(normalized) ? Number(normalized) : Number.NaN;
}

/**
 * Uma quantidade de ativo: aceita "1.000", "0,35", "0.35" e "0.350". O ponto antes de três algarismos separa milhares,
 * menos quando o número começa com zero: "0.350" é uma fração, não 350.
 */
export function parseQuantity(text: string): number {
  const trimmed = text.trim();
  const isGrouped = /^[1-9]\d{0,2}(\.\d{3})+(,\d+)?$/.test(trimmed);
  return Number((isGrouped ? trimmed.replaceAll(".", "") : trimmed).replace(",", "."));
}

const plain = [1, 2].map(
  (digits) => new Intl.NumberFormat("pt-BR", { maximumFractionDigits: digits, useGrouping: false })
);

/** "42,5": o número como se digita num campo, sem separador de milhar. */
export function formatDecimal(value: number, maxDigits: 1 | 2 = 1): string {
  return plain[maxDigits - 1].format(value);
}
