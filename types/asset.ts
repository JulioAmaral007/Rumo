import type { z } from "zod";

import type { ASSET_CLASSES, assetSchema } from "@/schemas/asset.schema";
import type { Quote } from "@/types/market";
import type { MonthKey } from "@/types/month";

export type AssetClass = (typeof ASSET_CLASSES)[number];

export type Asset = z.infer<typeof assetSchema>;

export type Operation = Asset["operations"][number];

/** Quanto se tem de um ativo e quanto custou (pelo preço médio). */
export interface Holding {
  quantity: number;
  cost: number;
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

export interface DividendMonth {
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
