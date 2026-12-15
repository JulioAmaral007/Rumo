/**
 * Preço teto e preço justo, os três métodos da calculadora da brapi (https://brapi.dev/calculadoras/preco-teto).
 * Conta pura, feita no navegador com o que a pessoa digita: nada é buscado nem guardado. É uma simulação, não uma
 * recomendação: cada método tem limites (ver `PRICE_CEILING_METHODS`).
 */
import { round2 } from "@/lib/utils";

export const PRICE_CEILING_METHOD_IDS = ["bazin", "graham", "gordon"] as const;
export type PriceCeilingMethodId = (typeof PRICE_CEILING_METHOD_IDS)[number];

/** Os percentuais de partida (% ao ano): os do exemplo da brapi, que a calculadora e as sugestões usam. */
export const DEFAULT_ASSUMPTIONS = { minYield: 6, requiredReturn: 12, growth: 5 } as const;

/** Graham: P/L até 15 vezes P/VP até 1,5. */
const GRAHAM_MULTIPLIER = 22.5;

/** Os números digitados; `null` é campo vazio ou que não é um número. Percentuais em "% ao ano" (6 = 6%). */
export interface PriceCeilingInput {
  price: number | null;
  /** Dividendos e JCP por ação nos últimos 12 meses, brutos. */
  dividends: number | null;
  minYield: number | null;
  /** LPA: lucro líquido de 12 meses ÷ ações. */
  eps: number | null;
  /** VPA: patrimônio líquido ÷ ações. */
  bvps: number | null;
  requiredReturn: number | null;
  growth: number | null;
}

export interface PriceCeilingMethod {
  id: PriceCeilingMethodId;
  /** `null` quando faltam números ou o método não vale para eles; `missing` diz o que falta ou por quê. */
  value: number | null;
  missing: string | null;
  /** (valor − cotação) ÷ valor: quanto a cotação está abaixo do valor, em fração. Negativa acima dele. */
  margin: number | null;
  /** valor ÷ cotação − 1: quanto a cotação teria de subir (ou cair) até o valor. */
  upside: number | null;
}

export interface PriceCeilingResult {
  methods: PriceCeilingMethod[];
  /** O menor valor entre os métodos que deram resultado: a leitura mais conservadora. */
  lowest: PriceCeilingMethod | null;
}

export const CHECKLIST_LEVELS = ["none", "low", "half", "most", "all"] as const;
export type ChecklistLevel = (typeof CHECKLIST_LEVELS)[number];

/** Os cortes são convenção do app, não de pesquisa: servem só para dar nome ao quanto da análise passou. */
const MOST_RATIO = 0.75;
const HALF_RATIO = 0.5;

export interface ChecklistReading {
  done: number;
  total: number;
  ratio: number;
  level: ChecklistLevel;
}

/** Quantos indicadores foram marcados como "passou", de quantos, e o nome dessa fração. Não é recomendação. */
export function readChecklist(done: number, total: number): ChecklistReading {
  const safeTotal = Math.max(0, total);
  const safeDone = Math.min(Math.max(0, done), safeTotal);
  const ratio = safeTotal === 0 ? 0 : safeDone / safeTotal;
  const level: ChecklistLevel =
    safeDone === 0 ? "none" : ratio === 1 ? "all" : ratio >= MOST_RATIO ? "most" : ratio >= HALF_RATIO ? "half" : "low";
  return { done: safeDone, total: safeTotal, ratio, level };
}

/** Lê "2,40", "2.40" ou "-1,5". Vazio ou que não é número vira `null`. */
export function parseDecimalInput(value: string): number | null {
  const text = value.trim().replace(",", ".");
  if (text === "" || !/^-?\d*\.?\d+$/.test(text)) return null;
  return Number(text);
}

function isPositive(value: number | null): value is number {
  return value !== null && value > 0;
}

type Calculation = { value: number } | { missing: string };

function bazin({ dividends, minYield }: PriceCeilingInput): Calculation {
  if (!isPositive(dividends)) return { missing: "Informe os dividendos por ação dos últimos 12 meses." };
  if (!isPositive(minYield)) return { missing: "Informe o dividend yield mínimo, maior que zero." };
  return { value: dividends / (minYield / 100) };
}

function graham({ eps, bvps }: PriceCeilingInput): Calculation {
  if (eps === null || bvps === null) return { missing: "Informe o LPA e o VPA." };
  // Com prejuízo ou patrimônio negativo, a raiz não existe.
  if (eps <= 0 || bvps <= 0) return { missing: "Não funciona com LPA ou VPA negativo ou zero: a raiz não tem resultado." };
  return { value: Math.sqrt(GRAHAM_MULTIPLIER * eps * bvps) };
}

function gordon({ dividends, requiredReturn, growth }: PriceCeilingInput): Calculation {
  if (!isPositive(dividends)) return { missing: "Informe os dividendos por ação dos últimos 12 meses." };
  if (requiredReturn === null || growth === null) return { missing: "Informe o retorno exigido e o crescimento." };
  // k − g perto de zero faz o valor ir ao infinito: a fórmula só vale com k maior que g.
  if (requiredReturn <= growth) return { missing: "O retorno exigido precisa ser maior que o crescimento dos dividendos." };
  const nextDividend = dividends * (1 + growth / 100);
  return { value: nextDividend / ((requiredReturn - growth) / 100) };
}

const CALCULATIONS: Record<PriceCeilingMethodId, (input: PriceCeilingInput) => Calculation> = {
  bazin,
  graham,
  gordon,
};

/** Que tipo de papel se avalia: em FII só o Bazin faz sentido (Graham pede lucro por ação, Gordon, dividendo que cresce). */
export type PriceCeilingAsset = "stock" | "fii";

export const METHODS_BY_ASSET: Record<PriceCeilingAsset, readonly PriceCeilingMethodId[]> = {
  stock: PRICE_CEILING_METHOD_IDS,
  fii: ["bazin"],
};

export function calculatePriceCeiling(
  input: PriceCeilingInput,
  methodIds: readonly PriceCeilingMethodId[] = PRICE_CEILING_METHOD_IDS
): PriceCeilingResult {
  const price = isPositive(input.price) ? input.price : null;

  const methods = methodIds.map<PriceCeilingMethod>((id) => {
    const calculation = CALCULATIONS[id](input);
    if ("missing" in calculation) return { id, value: null, missing: calculation.missing, margin: null, upside: null };
    const value = round2(calculation.value);
    return {
      id,
      value,
      missing: null,
      margin: price === null ? null : (value - price) / value,
      upside: price === null ? null : value / price - 1,
    };
  });

  const lowest = methods.reduce<PriceCeilingMethod | null>(
    (best, method) => (method.value !== null && (best === null || method.value < (best.value ?? Infinity)) ? method : best),
    null
  );
  return { methods, lowest };
}
