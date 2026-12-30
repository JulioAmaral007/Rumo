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
  /** O CDI a 100%, ao ano (0,1365 = 13,65%): o do período, ou a taxa salva com prazo curto. */
  annualCdi: number;
  /** A comparação usou a taxa de cada dia, do Banco Central; senão, a taxa salva no período todo. */
  usesOfficialCdi: boolean;
}

/** O imposto de uma venda de tudo hoje, estimado: só sobre posições com preço e com lucro. */
export interface TaxEstimate {
  total: number;
  /** O resultado das posições com preço, já sem o imposto. */
  netGain: number;
  /** Do maior imposto para o menor. */
  positions: { ticker: string; assetClass: AssetClass; tax: number; rate: number }[];
}

/** O patrimônio de um mês: ativos pelo que custaram e a reserva estimada. */
export interface WealthPoint {
  month: MonthKey;
  assetsAtCost: number;
  /** O mesmo custo separado por classe; só as que têm posição no mês. */
  classes: Partial<Record<AssetClass, number>>;
  reserve: number;
  total: number;
}

/** Quanto o patrimônio mudou no período do gráfico. */
export interface WealthGrowth {
  /** O mês de onde se conta; `null` quando só há um mês para olhar. */
  from: MonthKey | null;
  amount: number;
  /** O mês em que a reserva aparece no meio do período; `null` se já vinha de antes ou não existe. */
  reserveStart: MonthKey | null;
}

/** Um tipo de investimento num filtro: a reserva, uma classe de ativo ou todos. */
export type WealthFilter = AssetClass | "reserve" | "all";

/** Os números do topo de Investimentos. */
export interface PortfolioFigures {
  /** Ativos pelo preço de hoje mais a reserva. */
  netWorth: number;
  /** O que se pagou pelo que ainda se tem, mais a reserva. */
  invested: number;
  /** Ganho de capital mais proventos, dos ativos vendidos também. */
  profit: number;
  capitalGain: number;
  /** Tudo o que já foi recebido (bruto). */
  dividends: number;
  /** O recebido nos 12 meses até hoje. */
  yearDividends: number;
  /** O lucro sobre tudo o que foi comprado. */
  returnShare: number;
  /** `null` com menos de seis meses de carteira. */
  annualReturn: number | null;
}

/** Uma fatia da carteira. */
export interface MixSlice {
  id: string;
  /** De que tipo é; `rest` junta as menores. */
  kind: AssetClass | "reserve" | "rest";
  /** O código, quando a fatia é um ativo só. */
  ticker: string | null;
  /** Quantos ativos (ou fatias juntadas) há nela. */
  count: number;
  value: number;
  /** Sobre o que está na rosca (0,3 = 30%). */
  share: number;
}

/** Um ativo citado numa frase sobre o resultado. */
export interface AssetResultRef {
  ticker: string;
  assetClass: AssetClass;
  gain: number;
}

export interface AssetResultInsight {
  direction: "up" | "down" | "even";
  /** O resultado somado (preço e proventos), só das posições com preço atual. */
  total: number;
  /** Quantas posições têm preço atual, e quantas estão no lucro e no prejuízo. */
  priced: number;
  above: number;
  below: number;
  /** Quem sozinho responde por mais da metade do resultado; `null` sem um destaque. */
  dominant: AssetResultRef | null;
  /** O único ativo no lucro (ou no prejuízo), quando há um só. */
  onlyAbove: AssetResultRef | null;
  onlyBelow: AssetResultRef | null;
}

/** O resultado de um ativo, ou de vários somados, desde a primeira compra. */
export interface ResultTotal {
  /** Tudo o que foi comprado. */
  bought: number;
  /** Valor de hoje mais as vendas, menos as compras. */
  capitalGain: number;
  /** Os proventos já recebidos. */
  dividends: number;
  /** `capitalGain` mais `dividends`. */
  total: number;
  /** `total` sobre `bought`; 0 sem compras. */
  share: number;
}

export interface AssetResults {
  /** Por `asset.id`, dos vendidos também. */
  byId: ReadonlyMap<string, ResultTotal>;
  /** Os ativos que ainda se tem. */
  open: ResultTotal;
  /** Os vendidos por inteiro. */
  closed: ResultTotal;
}

/** Os proventos recebidos num ano. */
export interface DividendYear {
  year: number;
  amount: number;
}
