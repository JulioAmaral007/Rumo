/** O que as rotas `/api/quotes`, `/api/prices` e `/api/dividends` devolvem: dados já conferidos. */

/** De onde veio um preço: a tela diz o nome, e só o da brapi é uma cotação da B3. */
export type QuoteSource = "brapi" | "treasury" | "mercado-bitcoin" | "coingecko";

export interface Quote {
  /** O ticker pedido (a brapi pode responder com o código atual de um renomeado); no Tesouro, o nome na carteira. */
  symbol: string;
  name: string | null;
  price: number | null;
  /** Variação no dia, em %. */
  changePercent: number | null;
  /** Data de referência do preço (ISO); no Tesouro, só o dia ("YYYY-MM-DD"). `null` quando a fonte não informa. */
  time: string | null;
  source: QuoteSource;
}

/** Um provento anunciado, por ação ou cota. */
export interface DividendEvent {
  symbol: string;
  /** "DIVIDENDO", "JCP", "RENDIMENTO"… */
  label: string;
  /** Valor bruto por unidade, em reais. */
  rate: number;
  /** "YYYY-MM-DD": quem tinha o papel no fim deste dia recebe. */
  recordDate: string | null;
  /** "YYYY-MM-DD". */
  paymentDate: string | null;
}

type MarketProblemReason =
  /** 401 sem `BRAPI_API_KEY` no servidor. */
  | "missing_key"
  /** 401 com a chave configurada. */
  | "unauthorized"
  /** 403: o plano não inclui o dado. */
  | "forbidden"
  /** 429: cota ou requisições simultâneas. */
  | "rate_limited"
  /** As requisições de hoje acabaram (a cota do mês dividida por dia). */
  | "daily_limit"
  /** Proventos só são buscados nos dias 5 e 26 (teste do plano Pro) e não há resposta guardada. */
  | "scheduled"
  /** Não deu para contar a requisição no banco, então ela não saiu. */
  | "no_budget"
  /** A B3 não respondeu pelos proventos: vale o que já estava guardado. */
  | "exchange_unavailable"
  /** Rede, 5xx ou resposta que o app não entende. */
  | "unavailable";

export interface MarketProblem {
  reason: MarketProblemReason;
  /** Segundos do `Retry-After`, num 429. */
  retryAfter: number | null;
}

/** As requisições à brapi feitas hoje, e o teto do dia. */
export interface BrapiUsage {
  used: number;
  limit: number;
}

export interface QuotesResult {
  /** `null` quando não deu para ler o contador. */
  usage?: BrapiUsage | null;
  quotes: Quote[];
  /** Tickers sem cotação na brapi (404 ou fora de `results`). */
  missing: string[];
  problem: MarketProblem | null;
}

type PriceClass = "treasury" | "crypto";

/** Os preços de Tesouro e cripto. */
export interface PricesResult {
  quotes: Quote[];
  /** O que a fonte não reconheceu: um título sem o ano no nome, uma moeda que não existe. */
  missing: Record<PriceClass, string[]>;
  /** A fonte não respondeu. */
  failed: Record<PriceClass, boolean>;
}

export type DividendClass = "stock" | "fii" | "etf";

export interface DividendProblem extends MarketProblem {
  assetClass: DividendClass;
}

export interface DividendsResult {
  events: DividendEvent[];
  problems: DividendProblem[];
}
