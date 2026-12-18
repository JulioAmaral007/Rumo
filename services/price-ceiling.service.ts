/**
 * Preço teto e preço justo. Ação: os três métodos da calculadora da brapi (https://brapi.dev/calculadoras/preco-teto).
 * FII: dividend yield mensal, dividend yield anual e P/VP desejados (owner's request, 2026-12-18), no lugar do Bazin.
 * Conta pura, feita no navegador com o que a pessoa digita: nada é buscado nem guardado. É uma simulação, não uma
 * recomendação: cada método tem limites (ver `PRICE_CEILING_METHODS`).
 */
import { round2 } from "@/lib/utils";

export const STOCK_METHOD_IDS = ["bazin", "graham", "gordon"] as const;
export const FII_METHOD_IDS = ["dyMonthly", "dyAnnual", "pvp"] as const;
export const PRICE_CEILING_METHOD_IDS = [...STOCK_METHOD_IDS, ...FII_METHOD_IDS] as const;
export type PriceCeilingMethodId = (typeof PRICE_CEILING_METHOD_IDS)[number];

/**
 * Os números de partida: os da ação são os do exemplo da brapi (% ao ano); os do FII, os do exemplo do texto que o
 * dono trouxe (yield de 0,8% ao mês, 10% ao ano e P/VP 0,90), que a calculadora e as sugestões usam.
 */
export const DEFAULT_ASSUMPTIONS = {
  minYield: 6,
  requiredReturn: 12,
  growth: 5,
  fiiAnnualYield: 10,
  fiiMonthlyYield: 0.8,
  fiiPvp: 0.9,
} as const;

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
  /** FII: rendimento por cota de um mês típico. */
  monthlyDividend: number | null;
  /** FII: yield mensal desejado, em % ao mês (0,8 = 0,8%). */
  monthlyYield: number | null;
  /** FII: o P/VP máximo que se aceita pagar (0,9 = 90% do valor patrimonial). O VP por cota é `bvps`. */
  targetPvp: number | null;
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

/** FII, yield mensal: rendimento mensal ÷ yield mensal desejado. */
function dyMonthly({ monthlyDividend, monthlyYield }: PriceCeilingInput): Calculation {
  if (!isPositive(monthlyDividend)) return { missing: "Informe o rendimento mensal por cota." };
  if (!isPositive(monthlyYield)) return { missing: "Informe o yield mensal desejado, maior que zero." };
  return { value: monthlyDividend / (monthlyYield / 100) };
}

/** FII, yield anual: rendimentos de 12 meses ÷ yield anual desejado (a mesma conta do Bazin, com a meta do fundo). */
function dyAnnual({ dividends, minYield }: PriceCeilingInput): Calculation {
  if (!isPositive(dividends)) return { missing: "Informe os rendimentos por cota dos últimos 12 meses." };
  if (!isPositive(minYield)) return { missing: "Informe o yield anual desejado, maior que zero." };
  return { value: dividends / (minYield / 100) };
}

/** FII, P/VP: valor patrimonial por cota × P/VP desejado. Mede desconto sobre o patrimônio, não retorno. */
function pvp({ bvps, targetPvp }: PriceCeilingInput): Calculation {
  if (!isPositive(bvps)) return { missing: "Informe o valor patrimonial por cota (VP)." };
  if (!isPositive(targetPvp)) return { missing: "Informe o P/VP desejado, maior que zero." };
  return { value: bvps * targetPvp };
}

const CALCULATIONS: Record<PriceCeilingMethodId, (input: PriceCeilingInput) => Calculation> = {
  bazin,
  graham,
  gordon,
  dyMonthly,
  dyAnnual,
  pvp,
};

export const METHOD_NAMES: Record<PriceCeilingMethodId, string> = {
  bazin: "Bazin",
  graham: "Graham",
  gordon: "Gordon",
  dyMonthly: "Yield mensal",
  dyAnnual: "Yield anual",
  pvp: "P/VP",
};

/** Que tipo de papel se avalia: Graham pede lucro por ação e Gordon, dividendo que cresce, e um fundo não tem nenhum dos dois. */
export type PriceCeilingAsset = "stock" | "fii";

export const METHODS_BY_ASSET: Record<PriceCeilingAsset, readonly PriceCeilingMethodId[]> = {
  stock: STOCK_METHOD_IDS,
  fii: FII_METHOD_IDS,
};

export function calculatePriceCeiling(
  input: PriceCeilingInput,
  methodIds: readonly PriceCeilingMethodId[] = STOCK_METHOD_IDS,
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
