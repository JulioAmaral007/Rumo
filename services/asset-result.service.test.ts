import { describe, expect, it } from "vitest";

import { getPerformance } from "@/services/asset-performance.service";
import { getAssetResultInsight, getAssetResults } from "@/services/asset-result.service";
import { summarizeAssets } from "@/services/asset.service";
import type { Asset, AssetClass, DividendPayment, Operation } from "@/types/asset";
import type { Quote } from "@/types/market";

const operation = (type: Operation["type"], quantity: number, price: number, date = "2026-01-10"): Operation => ({
  id: `${type}-${date}-${price}`,
  type,
  quantity,
  price,
  date,
});

const asset = (ticker: string, operations: Operation[], assetClass: AssetClass = "fii"): Asset => ({
  id: ticker,
  assetClass,
  ticker,
  internationalKind: null,
  operations,
  manualPrice: null,
  manualDividends: {},
});

const pay = (ticker: string, amount: number, upcoming = false): DividendPayment => ({
  assetId: ticker,
  ticker,
  label: null,
  amount,
  detail: null,
  paymentDate: null,
  month: "2026-03",
  upcoming,
});

/** Cada ativo com uma cota comprada a 100, ao preço de hoje dado. */
function summarize(assets: Asset[], prices: Record<string, number>) {
  const quotes = new Map(
    Object.entries(prices).map(([symbol, price]): [string, Quote] => [
      symbol,
      { symbol, name: null, price, changePercent: null, time: null, source: "brapi" },
    ])
  );
  return summarizeAssets(assets, quotes);
}

const share = (ticker: string, assetClass?: AssetClass) => asset(ticker, [operation("buy", 1, 100)], assetClass);

describe("getAssetResults", () => {
  const assets = [
    asset("MXRF11", [operation("buy", 10, 10), operation("sell", 4, 9, "2026-02-10")]),
    asset("CPTS11", [operation("buy", 10, 8), operation("sell", 10, 7.5, "2026-02-10")]),
  ];
  const payments = [pay("MXRF11", 3), pay("MXRF11", 99, true), pay("CPTS11", 12)];
  const summary = summarize(assets, { MXRF11: 9.5 });
  const results = getAssetResults(summary, payments);

  it("soma o preço de hoje, as vendas e os proventos recebidos", () => {
    // 6 cotas a 9,50 mais 36 da venda, contra 100 comprados.
    expect(results.byId.get("MXRF11")).toEqual({ bought: 100, capitalGain: -7, dividends: 3, total: -4, share: -0.04 });
  });

  it("mostra o que um ativo vendido por inteiro deixou", () => {
    expect(results.byId.get("CPTS11")).toEqual({ bought: 80, capitalGain: -5, dividends: 12, total: 7, share: 0.0875 });
    expect(results.closed.total).toBe(7);
  });

  it("os que se tem mais os vendidos dão o lucro total da carteira", () => {
    const performance = getPerformance(assets, summary, payments, 13.65, "2026-12-29");
    expect(results.open.total + results.closed.total).toBeCloseTo(performance.totalGain);
    expect(results.open.dividends + results.closed.dividends).toBeCloseTo(performance.dividends);
  });
});

describe("getAssetResultInsight", () => {
  const getInsight = (assets: Asset[], prices: Record<string, number>, payments: DividendPayment[] = []) => {
    const summary = summarize(assets, prices);
    return getAssetResultInsight(summary, getAssetResults(summary, payments));
  };

  it("destaca quem sozinho responde por mais da metade da queda", () => {
    const insight = getInsight(
      [share("TRXF11"), share("MXRF11"), share("IPCA", "treasury")],
      { TRXF11: 40, MXRF11: 80, IPCA: 101 }
    );
    expect(insight).toMatchObject({ direction: "down", total: -79, priced: 3, above: 1, below: 2 });
    expect(insight.dominant).toEqual({ ticker: "TRXF11", assetClass: "fii", gain: -60 });
    expect(insight.onlyAbove?.ticker).toBe("IPCA");
  });

  it("conta os proventos: quem caiu menos do que pagou está no lucro", () => {
    expect(getInsight([share("MXRF11")], { MXRF11: 95 }, [pay("MXRF11", 8)])).toMatchObject({ direction: "up", total: 3, above: 1 });
  });

  it("não destaca ninguém quando há um só puxando", () => {
    expect(getInsight([share("AAAA11"), share("BBBB11")], { AAAA11: 50, BBBB11: 110 }).dominant).toBeNull();
  });

  it("deixa de fora quem não tem preço atual", () => {
    expect(getInsight([share("BTC", "crypto")], {})).toMatchObject({ direction: "even", priced: 0, above: 0, below: 0 });
  });
});
