"use client";

import { useMemo } from "react";

import type { Asset } from "@/types/asset";
import type { PricesResult, Quote, QuotesResult } from "@/types/market";

import { pricesUrl, quotesUrl } from "./market-urls";
import { useMarketData } from "./use-market-data";

export interface QuotesStatus {
  /** As cotações da B3, pela brapi. */
  exchange: QuotesResult | null;
  /** Os preços de Tesouro e cripto. */
  prices: PricesResult | null;
  isLoading: boolean;
  /** Uma das rotas do app não respondeu. */
  failed: boolean;
  onReload: () => void;
}

/** O preço de hoje de cada ativo, das duas rotas: a brapi (com cota) e as fontes abertas. */
export function useQuotes(assets: Asset[]) {
  const exchangeUrl = quotesUrl(assets);
  const openUrl = pricesUrl(assets);
  const exchange = useMarketData<QuotesResult>(exchangeUrl);
  const prices = useMarketData<PricesResult>(openUrl);

  const bySymbol = useMemo(
    () =>
      new Map<string, Quote>(
        [...(exchange.data?.quotes ?? []), ...(prices.data?.quotes ?? [])].map((quote) => [quote.symbol, quote])
      ),
    [exchange.data, prices.data]
  );

  const isLoading = exchange.isLoading || prices.isLoading;
  const failed = exchange.failed || prices.failed;
  const { reload: reloadExchange } = exchange;
  const { reload: reloadPrices } = prices;
  const status = useMemo<QuotesStatus>(
    () => ({
      exchange: exchange.data,
      prices: prices.data,
      isLoading,
      failed,
      onReload: () => {
        reloadExchange();
        reloadPrices();
      },
    }),
    [exchange.data, prices.data, isLoading, failed, reloadExchange, reloadPrices]
  );

  return {
    bySymbol,
    status,
    /** A primeira busca de alguma das fontes ainda não voltou: há ativo sem o preço de hoje. */
    isFirstLoad: (exchange.isLoading && !exchange.data) || (prices.isLoading && !prices.data),
    /** Todas responderam: os preços na tela são os de agora. */
    isSettled: [
      { url: exchangeUrl, ...exchange },
      { url: openUrl, ...prices },
    ].every(({ url, data, isLoading: isPending }) => url === null || (data !== null && !isPending)),
  };
}
