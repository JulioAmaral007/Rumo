/** Nomes, cores e textos que os cards de ativos dividem. */
import { dayMonthLabel, isDateValue } from "@/lib/month";
import { formatCurrencyBRL } from "@/lib/utils";
import type { Asset, AssetClass, AssetSummary, InternationalKind } from "@/types/asset";
import type { DividendProblem, MarketProblem, Quote, QuoteSource } from "@/types/market";

interface ClassInfo {
  /** Para a classe toda (legendas). */
  label: string;
  /** Para um ativo só (a linha da tabela). */
  one: string;
  /** Num botão. */
  short: string;
  /** Cor do bloco no mapa do patrimônio e do ponto na tabela. Sempre com o nome escrito junto. */
  color: string;
}

export const CLASS_INFO: Record<AssetClass, ClassInfo> = {
  stock: { label: "Ações", one: "Ação", short: "Ação", color: "bg-asset-stock" },
  fii: { label: "Fundos imobiliários", one: "Fundo imobiliário", short: "FII", color: "bg-asset-fii" },
  etf: { label: "ETFs", one: "ETF", short: "ETF", color: "bg-asset-etf" },
  treasury: { label: "Tesouro", one: "Tesouro", short: "Tesouro", color: "bg-asset-treasury" },
  crypto: { label: "Cripto", one: "Cripto", short: "Cripto", color: "bg-asset-crypto" },
  international: { label: "Internacionais", one: "Internacional", short: "Exterior", color: "bg-asset-international" },
};

const COUNT_WORDS = ["zero", "um", "dois", "três", "quatro", "cinco", "seis", "sete", "oito", "nove", "dez"];
const FEMININE_COUNT_WORDS: Record<number, string> = { 1: "uma", 2: "duas" };

/** O número por extenso até dez ("quatro", "duas"); acima disso, em algarismos. */
export function spellCount(count: number, isFeminine = false): string {
  return (isFeminine ? FEMININE_COUNT_WORDS[count] : undefined) ?? COUNT_WORDS[count] ?? String(count);
}

/** O tipo de um ativo do exterior: o nome na lista e o exemplo de código. */
export const INTERNATIONAL_KIND_INFO: Record<InternationalKind, { label: string; example: string }> = {
  stock: { label: "Ação", example: "Ex.: AAPL" },
  etf: { label: "ETF", example: "Ex.: VOO" },
  bdr: { label: "BDR", example: "Ex.: AAPL34" },
};

/** "Internacionais" ou, quando o tipo é conhecido, "Internacionais · ETF". */
export function describeAssetClass(asset: Pick<Asset, "assetClass" | "internationalKind">): string {
  const { label } = CLASS_INFO[asset.assetClass];
  return asset.internationalKind ? `${label} · ${INTERNATIONAL_KIND_INFO[asset.internationalKind].label}` : label;
}

/** O preço de fora vem em dólar; o de um BDR, negociado na B3, já é em reais. */
export function isPricedInDollars({ assetClass, internationalKind }: Pick<Asset, "assetClass" | "internationalKind">): boolean {
  return assetClass === "international" && internationalKind !== "bdr";
}

const quantityFormat =new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 6 });
export const formatQuantity = (quantity: number) => quantityFormat.format(quantity);

/** Como cada classe chama o que se compra: uma ação, uma cota de fundo, um título. */
const UNIT_NAMES: Record<AssetClass, { one: string; many: string }> = {
  stock: { one: "ação", many: "ações" },
  fii: { one: "cota", many: "cotas" },
  etf: { one: "cota", many: "cotas" },
  treasury: { one: "título", many: "títulos" },
  crypto: { one: "unidade", many: "unidades" },
  international: { one: "unidade", many: "unidades" },
};

/** "8 cotas", "1 ação", "0,0025 unidades". */
export function formatUnits(assetClass: AssetClass, quantity: number): string {
  const { one, many } = UNIT_NAMES[assetClass];
  return `${formatQuantity(quantity)} ${quantity === 1 ? one : many}`;
}

/** Aceita "1.000", "0,35" e "0.35". */
export function parseQuantity(value: string): number {
  const text = value.trim();
  const isGrouped = /^\d{1,3}(\.\d{3})+(,\d+)?$/.test(text);
  return Number((isGrouped ? text.replaceAll(".", "") : text).replace(",", "."));
}

const rateFormat = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  minimumFractionDigits: 2,
  maximumFractionDigits: 4,
});
/** Um valor por ação ou cota, que costuma ter mais de duas casas. */
export const formatRate = (rate: number) => rateFormat.format(rate);

const shareFormat = new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 0 });
export const formatShare = (share: number) => shareFormat.format(share);

const changeFormat = new Intl.NumberFormat("pt-BR", {
  style: "percent",
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
  signDisplay: "exceptZero",
});
/** De uma fração: 0,109 → "+10,9%". */
export const formatChange = (share: number) => changeFormat.format(share);

const exactShareFormat = new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 1 });
/** Uma fatia com uma casa quando precisa: 4,6% não pode virar "5%" ao lado de um limite de 5%. */
export const formatShareExact = (share: number) => exactShareFormat.format(share);

/**
 * A fatia ao lado do seu limite. Fora dele, a casa arredonda para longe do limite: 30,04% não pode aparecer como "30%"
 * num máximo de 30%, nem 9,96% como "10%" num mínimo de 10%.
 */
export function formatLimitShare(share: number, kind: "max" | "min", isOk: boolean): string {
  if (isOk) return formatShareExact(share);
  const perMille = kind === "max" ? Math.ceil(share * 1000 - 1e-6) : Math.floor(share * 1000 + 1e-6);
  return formatShareExact(perMille / 1000);
}

/** O ganho sempre com sinal: a cor não carrega o sentido sozinha. */
export function formatSigned(value: number): string {
  return `${value > 0 ? "+" : ""}${formatCurrencyBRL(value)}`;
}

/** O horário da B3, em qualquer fuso do aparelho. */
const referenceFormat = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo",
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

/** Os preços automáticos da carteira que vieram de uma das fontes. */
export function listQuotes(summary: AssetSummary, sources: readonly QuoteSource[]): Quote[] {
  return summary.groups
    .flatMap((group) => group.positions)
    .flatMap(({ quote }) => (quote && sources.includes(quote.source) ? [quote] : []));
}

/** A cotação mais recente da B3, como "07/12, 18:00" (a data de referência mais nova); `null` sem nenhuma datada. */
export function latestQuoteReference(summary: AssetSummary): string | null {
  const times = listQuotes(summary, ["brapi"])
    .flatMap(({ time }) => (time ? [time] : []))
    .filter((time) => formatReference(time) !== null)
    .sort();
  return formatReference(times.at(-1) ?? null);
}

/** Data de referência de um preço: "29/11, 03:59" ou, no Tesouro, só o dia. `null` se a fonte não deu uma data válida. */
export function formatReference(time: string | null): string | null {
  if (!time) return null;
  // Um dia sem hora lido como instante cairia na véspera, no horário de Brasília.
  if (isDateValue(time)) return dayMonthLabel(time);
  const date = new Date(time);
  return Number.isNaN(date.getTime()) ? null : referenceFormat.format(date);
}

function formatWait(seconds: number | null): string {
  if (seconds === null) return "daqui a pouco";
  if (seconds < 90) return `daqui a ${seconds} s`;
  if (seconds < 5400) return `daqui a ${Math.ceil(seconds / 60)} min`;
  if (seconds < 172_800) return `daqui a ${Math.ceil(seconds / 3600)} h`;
  return `daqui a ${Math.ceil(seconds / 86_400)} dias`;
}

export function describeQuoteProblem({ reason, retryAfter }: MarketProblem): string {
  switch (reason) {
    case "missing_key":
      return "Falta a chave da brapi (BRAPI_API_KEY) no servidor. Sem ela, só há cotação de PETR4, VALE3, MGLU3 e ITUB4.";
    case "unauthorized":
      return "A brapi recusou a chave. Confira a BRAPI_API_KEY no painel da brapi.dev.";
    case "forbidden":
      return "O seu plano da brapi não inclui estas cotações.";
    case "daily_limit":
      return `As requisições de hoje à brapi acabaram. O que já tinha sido buscado continua na tela; novas buscas ${formatWait(retryAfter)}.`;
    case "scheduled":
      return `A brapi, que é a reserva da B3 nos proventos, só é consultada nos dias 5 e 26, para poupar o teste do plano Pro. Próxima busca ${formatWait(retryAfter)}.`;
    case "exchange_unavailable":
      return "A B3 não respondeu agora: os proventos podem estar desatualizados.";
    case "no_budget":
      return "Não foi possível contar as requisições, então a brapi não foi chamada. Rode supabase/add-brapi-budget.sql no Supabase.";
    case "rate_limited":
      return `O limite de requisições da brapi foi atingido. Tente ${formatWait(retryAfter)}.`;
    default:
      return "A brapi não respondeu.";
  }
}

const DIVIDEND_PLAN = {
  stock: { of: "ações", plan: "Startup" },
  fii: { of: "FIIs", plan: "Pro" },
  etf: { of: "ETFs", plan: "Pro" },
} as const;

/** Uma frase por motivo: o plano varia com a classe; os outros problemas valem para todas. */
export function describeDividendProblems(problems: DividendProblem[]): string[] {
  const messages = problems.map((problem) => {
    if (problem.reason !== "forbidden") return describeQuoteProblem(problem);
    const { of, plan } = DIVIDEND_PLAN[problem.assetClass];
    return `O seu plano da brapi não inclui proventos de ${of} (a partir do plano ${plan}).`;
  });
  return [...new Set(messages)];
}
