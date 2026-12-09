import type { AssetClass } from "./asset";
import type { MonthKey } from "./month";

/** O resultado de todos os ativos (inclusive os vendidos) e o que o mesmo dinheiro teria dado no CDI. */
export interface AssetPerformance {
  /** Tudo o que foi comprado. */
  bought: number;
  /** Valor de hoje + vendas + proventos recebidos − compras. */
  totalGain: number;
  /** O pedaço do resultado que são proventos já recebidos (bruto). */
  dividends: number;
  /** `totalGain` sobre `bought`; 0 sem compras. */
  totalShare: number;
  /** O resultado se cada compra e venda tivesse ido para um CDI a 100%, mesmas datas. */
  cdiGain: number;
  /** `totalGain − cdiGain`: positivo, a carteira ganhou do CDI. */
  difference: number;
  /** A primeira operação ("YYYY-MM-DD"); `null` sem nenhuma. */
  firstDate: string | null;
  days: number;
  /** Retorno anualizado do dinheiro (XIRR). `null` com prazo curto, que deixaria o número sem sentido. */
  annualReturn: number | null;
  /** O CDI a 100%, ao ano (0,1365 = 13,65%). */
  annualCdi: number;
}

/** O imposto de uma venda de tudo hoje, estimado: só sobre posições com preço e com lucro. */
export interface TaxEstimate {
  total: number;
  /** O resultado das posições com preço, já sem o imposto. */
  netGain: number;
  /** Do maior imposto para o menor. */
  positions: { ticker: string; assetClass: AssetClass; tax: number; rate: number }[];
}

/** Os destinos do próximo aporte. */
export type ContributionReason =
  | { type: "reserve"; missing: number }
  | { type: "international"; share: number; limit: number }
  | { type: "room"; share: number; limit: number }
  | { type: "no-cap" };

export interface ContributionStep {
  id: string;
  label: string;
  amount: number;
  /** Um ativo da classe que ainda tem folga no teto por ativo; `null` quando não há como apontar. */
  ticker: string | null;
  /** Em quantos ativos, no mínimo, repartir o valor para nenhum passar do teto por ativo (1 quando não se aplica). */
  spreadOver: number;
  reason: ContributionReason;
}

export interface ContributionPlan {
  /** O que há para aportar: o aporte médio ou, sem histórico, uma quantia de referência. */
  amount: number;
  isReference: boolean;
  steps: ContributionStep[];
  /** Limites fora: quanto custaria voltar só aportando e quantos aportes desse tamanho isso leva. */
  breaches: { label: string; contribute: number; months: number }[];
}

/** O patrimônio de um mês: ativos pelo que custaram e a reserva estimada. */
export interface WealthPoint {
  month: MonthKey;
  assetsAtCost: number;
  reserve: number;
  total: number;
}
