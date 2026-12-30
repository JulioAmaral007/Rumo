import type { z } from "zod";

import type { ASSET_CLASSES, INTERNATIONAL_KINDS, assetSchema } from "@/schemas/asset.schema";
import type { Quote } from "@/types/market";
import type { MonthKey } from "@/types/month";

export type AssetClass = (typeof ASSET_CLASSES)[number];

export type InternationalKind = (typeof INTERNATIONAL_KINDS)[number];

export type Asset = z.infer<typeof assetSchema>;

export type Operation = Asset["operations"][number];

/** Quanto se tem de um ativo e quanto custou (pelo preço médio). */
export interface Holding {
  quantity: number;
  cost: number;
}

/** O que uma compra ou venda, ainda não gravada, muda na posição de um ativo (o preço atual não muda). */
export interface OperationPreview {
  /** Quantidade × preço da operação. */
  total: number;
  quantityBefore: number;
  quantityAfter: number;
  averageBefore: number;
  averageAfter: number;
  investedBefore: number;
  investedAfter: number;
  gainBefore: number;
  gainAfter: number;
  gainShareBefore: number;
  gainShareAfter: number;
  /** Numa venda, o resultado dela contra o preço médio da data; 0 na compra. */
  realized: number;
  /** `false` se a operação deixaria a quantidade negativa em alguma data (venda de mais do que se tinha). */
  isValid: boolean;
}

/** O patrimônio e a fatia de uma classe depois de uma compra nova. */
export interface WealthPreview {
  netWorthBefore: number;
  netWorthAfter: number;
  classShareBefore: number;
  classShareAfter: number;
}

/** O que a brapi informa de um ativo num mês, antes de qualquer valor anotado à mão. */
export interface FetchedDividend {
  amount: number;
  /** Uma parte por pagamento: a quantidade que se tinha na data-com e o valor por unidade. */
  parts: { quantity: number; rate: number }[];
}

/** De onde vem o preço atual: a brapi, o digitado ou, sem nenhum dos dois, o preço médio pago. */
export type PriceSource = "quote" | "manual" | "cost";

export interface AssetPosition {
  asset: Asset;
  quantity: number;
  averagePrice: number;
  invested: number;
  price: number;
  priceSource: PriceSource;
  /** A cotação da brapi, quando é dela o preço. */
  quote: Quote | null;
  value: number;
  gain: number;
  /** Ganho sobre o investido (0,1 = 10%). */
  gainShare: number;
}

export interface AssetGroup {
  assetClass: AssetClass;
  positions: AssetPosition[];
  value: number;
  invested: number;
}

export interface AssetSummary {
  /** Só as classes com alguma posição aberta. */
  groups: AssetGroup[];
  /** Ativos já vendidos por inteiro: sem valor, mas ainda editáveis. */
  closed: Asset[];
  invested: number;
  value: number;
  gain: number;
  /** Posições sem preço atual, contadas pelo que custaram. */
  atCost: number;
}

export interface DividendPayment {
  assetId: string;
  ticker: string;
  /** "DIVIDENDO", "JCP", "RENDIMENTO"…; `null` no anotado à mão. */
  label: string | null;
  amount: number;
  /** `null` no anotado à mão. */
  detail: { quantity: number; rate: number; recordDate: string } | null;
  paymentDate: string | null;
  /** `null` quando ainda não há data de pagamento. */
  month: MonthKey | null;
  /** Anunciado, mas ainda não pago. */
  upcoming: boolean;
}

interface DividendMonth {
  month: MonthKey;
  received: number;
  upcoming: number;
}

export interface DividendSummary {
  month: MonthKey;
  /** Os pagamentos do mês, do primeiro ao último. */
  payments: DividendPayment[];
  received: number;
  upcoming: number;
  /** Os 12 meses que terminam no mês. */
  history: DividendMonth[];
  /** Recebido nesses 12 meses. */
  historyReceived: number;
  /** Tudo o que está anunciado e ainda não foi pago, de qualquer mês. */
  announced: number;
}

interface ContributionMonth {
  month: MonthKey;
  /** O que se comprou no mês (quantidade vezes preço, sem corretagem). */
  bought: number;
  sold: number;
}

export interface ContributionSummary {
  month: MonthKey;
  /** Os 12 meses que terminam no mês. */
  history: ContributionMonth[];
  /** Comprado nesses 12 meses. */
  total: number;
  /**
   * Dinheiro novo por mês, em média: as compras menos as vendas (nunca abaixo de zero), contando só os meses desde a
   * primeira operação (quem começou há 3 meses não divide por 12).
   */
  average: number;
  /** Quantos meses entram na média. */
  activeMonths: number;
  /** Em quantos deles houve compra. */
  buyingMonths: number;
  /** Meses seguidos com compra, até o mês escolhido (inclusive). */
  streak: number;
}

/** Um limite da carteira: o que se mede, o teto ou piso e onde a carteira está. */
export interface AllocationCheck {
  id: "stock" | "fii" | "international" | "single-stock" | "single-fii" | "crypto";
  label: string;
  /** `max`: não passar do limite; `min`: não ficar abaixo. */
  kind: "max" | "min";
  /** Fração do patrimônio: ativos mais o guardado a CDI (0,3 = 30%). */
  limit: number;
  /** Onde a carteira está. Nos limites por ativo, a fatia do maior deles. */
  share: number;
  isOk: boolean;
  /** Nos limites por ativo, quem passou (do maior para o menor); vazio nos demais. */
  offenders: { ticker: string; share: number }[];
  /** No piso dos internacionais, os ativos de ouro deixados fora da conta, com a fatia de cada; vazio nos demais. */
  excluded: { ticker: string; share: number }[];
  /** O que falta para cumprir, em reais; `null` quando já cumpre. */
  fix: AllocationFix | null;
}

/** Os limites se cumprem só aportando (pedido do dono, 2026-12-10): vender não é sugerido. */
export interface AllocationFix {
  /** No `max`, aportar fora do que passou (dilui); no `min`, comprar da própria classe. Aumenta a base. */
  contribute: number;
  /** No `max`: esse aporte, feito na reserva ou no Tesouro, deixaria os internacionais abaixo do piso. */
  reserveBreaksFloor: boolean;
}

/** Os ativos que não estão pelo preço de agora, por código. */
export interface OutdatedPrices {
  /** Sem cotação nem preço digitado: contados pelo preço médio. */
  atCost: string[];
  /** Com preço digitado há muito tempo. */
  stale: string[];
}

/** O ativo que pesa demais na carteira. */
export interface Concentration {
  ticker: string;
  /** Fatia do valor dos ativos (0,42 = 42%). */
  share: number;
  value: number;
}
