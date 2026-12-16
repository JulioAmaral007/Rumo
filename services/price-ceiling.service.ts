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
  /** A pessoa tirou este método da conta: o valor aparece, mas não disputa o menor. */
  isIgnored: boolean;
}

export interface PriceCeilingResult {
  methods: PriceCeilingMethod[];
  /** O menor valor entre os métodos que deram resultado: a leitura mais conservadora. */
  lowest: PriceCeilingMethod | null;
}

/** A marca de um indicador: sem marca ele está "a verificar", nunca "passou". */
export type ChecklistMark = "pass" | "warn";

export interface ChecklistCount {
  pass: number;
  warn: number;
  /** Os que ainda não têm marca. */
  pending: number;
  total: number;
}

/** Quantos indicadores passaram, pedem atenção ou faltam verificar. Contagem simples, sem pesos: não é recomendação. */
export function countChecklist(marks: readonly (ChecklistMark | undefined)[]): ChecklistCount {
  const pass = marks.filter((mark) => mark === "pass").length;
  const warn = marks.filter((mark) => mark === "warn").length;
  return { pass, warn, pending: marks.length - pass - warn, total: marks.length };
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
  methodIds: readonly PriceCeilingMethodId[] = PRICE_CEILING_METHOD_IDS,
  ignored: readonly PriceCeilingMethodId[] = []
): PriceCeilingResult {
  const price = isPositive(input.price) ? input.price : null;

  const methods = methodIds.map<PriceCeilingMethod>((id) => {
    const calculation = CALCULATIONS[id](input);
    const isIgnored = ignored.includes(id);
    if ("missing" in calculation) {
      return { id, value: null, missing: calculation.missing, margin: null, upside: null, isIgnored };
    }
    const value = round2(calculation.value);
    return {
      id,
      value,
      missing: null,
      margin: price === null ? null : (value - price) / value,
      upside: price === null ? null : value / price - 1,
      isIgnored,
    };
  });

  const lowest = methods.reduce<PriceCeilingMethod | null>(
    (best, method) => (!method.isIgnored && method.value !== null && (best === null || method.value < (best.value ?? Infinity)) ? method : best),
    null
  );
  return { methods, lowest };
}

/** Quanto o Gordon muda se o crescimento for um pouco menor ou maior: ele é o método mais sensível a esse número. */
export const GORDON_GROWTH_STEP = 2;

export interface GordonSensitivity {
  growth: number;
  value: number | null;
}

export function getGordonSensitivity(input: PriceCeilingInput): GordonSensitivity[] {
  if (input.growth === null) return [];
  const { growth } = input;
  return [growth - GORDON_GROWTH_STEP, growth, growth + GORDON_GROWTH_STEP].map((value) => {
    const calculation = gordon({ ...input, growth: value });
    return { growth: value, value: "value" in calculation ? round2(calculation.value) : null };
  });
}
