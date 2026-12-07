import { describe, expect, it } from "vitest";

import { getConcentration, summarizeAssets, summarizeContributions } from "@/services/asset.service";
import type { Asset, AssetClass, AssetPosition, AssetSummary } from "@/types/asset";
import type { Quote } from "@/types/market";

function asset(ticker: string, assetClass: AssetClass, operations: Asset["operations"]): Asset {
  return { id: ticker, assetClass, ticker, operations, manualPrice: null, manualDividends: {} };
}

const buy = (date: string, quantity: number, price: number): Asset["operations"][number] => ({
  id: `${date}-${quantity}`,
  date,
  type: "buy",
  quantity,
  price,
});

describe("aportes por mês", () => {
  const assets = [
    asset("PETR4", "stock", [buy("2026-09-10", 10, 30), buy("2026-11-05", 5, 40)]),
    asset("MXRF11", "fii", [buy("2026-10-02", 100, 10), buy("2026-11-20", 50, 10)]),
  ];

  it("soma as compras de todos os ativos em cada mês, nos 12 meses até o escolhido", () => {
    const summary = summarizeContributions(assets, "2026-11");
    expect(summary.history).toHaveLength(12);
    expect(summary.history[0].month).toBe("2025-12");
    expect(summary.history.at(-1)).toMatchObject({ month: "2026-11", bought: 700 });
    expect(summary.history.find((item) => item.month === "2026-09")?.bought).toBe(300);
    expect(summary.history.find((item) => item.month === "2026-10")?.bought).toBe(1000);
    expect(summary.total).toBe(2000);
  });

  it("a média conta só os meses desde a primeira operação", () => {
    const summary = summarizeContributions(assets, "2026-11");
    expect(summary).toMatchObject({ activeMonths: 3, average: 666.67, buyingMonths: 3 });
  });

  it("conta os meses seguidos com compra, até o mês escolhido", () => {
    expect(summarizeContributions(assets, "2026-11").streak).toBe(3);
    expect(summarizeContributions(assets, "2026-12").streak).toBe(0);
    expect(summarizeContributions(assets, "2026-10").streak).toBe(2);
  });

  it("não conta vendas como aporte, mas as registra no mês", () => {
    const sold = asset("VALE3", "stock", [
      buy("2026-11-01", 10, 50),
      { id: "s", date: "2026-11-15", type: "sell", quantity: 4, price: 60 },
    ]);
    expect(summarizeContributions([sold], "2026-11").history.at(-1)).toMatchObject({ bought: 500, sold: 240 });
  });

  it("antes da primeira operação não há média", () => {
    expect(summarizeContributions(assets, "2026-08")).toMatchObject({ activeMonths: 0, average: 0, total: 0 });
  });
});

describe("concentração", () => {
  function position(ticker: string, assetClass: AssetClass, value: number): AssetPosition {
    return {
      asset: asset(ticker, assetClass, [buy("2026-01-01", 1, value)]),
      quantity: 1,
      averagePrice: value,
      invested: value,
      price: value,
      priceSource: "quote",
      quote: null,
      value,
      gain: 0,
      gainShare: 0,
    };
  }
  function summaryOf(positions: AssetPosition[]): AssetSummary {
    const value = positions.reduce((total, item) => total + item.value, 0);
    return {
      groups: [{ assetClass: "stock", positions, value, invested: value }],
      closed: [],
      invested: value,
      value,
      gain: 0,
      atCost: 0,
    };
  }

  it("avisa quando um ativo passa de 30% do valor", () => {
    const result = getConcentration(
      summaryOf([
        position("PETR4", "stock", 5000),
        position("VALE3", "stock", 2000),
        position("MXRF11", "fii", 2000),
        position("ITUB4", "stock", 1000),
      ])
    );
    expect(result).toMatchObject({ ticker: "PETR4", share: 0.5, value: 5000 });
  });

  it("não avisa com a carteira equilibrada", () => {
    const equal = ["PETR4", "VALE3", "ITUB4", "WEGE3"].map((ticker) => position(ticker, "stock", 2500));
    expect(getConcentration(summaryOf(equal))).toBeNull();
  });

  it("não avisa com menos de quatro ativos: a divisão já deixa um deles grande", () => {
    const three = [position("PETR4", "stock", 9000), position("VALE3", "stock", 500), position("MXRF11", "fii", 500)];
    expect(getConcentration(summaryOf(three))).toBeNull();
  });

  it("o Tesouro pesado não acende o aviso", () => {
    const result = getConcentration(
      summaryOf([
        position("Selic 2029", "treasury", 8000),
        position("PETR4", "stock", 1000),
        position("VALE3", "stock", 500),
        position("MXRF11", "fii", 500),
      ])
    );
    expect(result).toBeNull();
  });
});

describe("criptoativos", () => {
  const quote: Quote = { symbol: "BTC", name: null, price: 1, changePercent: null, time: null };

  it("valem o preço digitado, sem usar cotação de ação com o mesmo código", () => {
    const bitcoin = { ...asset("BTC", "crypto", [buy("2026-12-01", 0.0025, 500_000)]), manualPrice: { price: 520_000, date: "2026-12-07" } };
    const summary = summarizeAssets([bitcoin], new Map([["BTC", quote]]));
    expect(summary.value).toBe(1300);
    expect(summary.invested).toBe(1250);
    expect(summary.groups[0]?.assetClass).toBe("crypto");
    expect(summary.groups[0]?.positions[0]?.priceSource).toBe("manual");
  });

  it("sem preço digitado, fica ao custo", () => {
    const summary = summarizeAssets([asset("BTC", "crypto", [buy("2026-12-01", 0.0025, 500_000)])], new Map());
    expect(summary.value).toBe(1250);
    expect(summary.atCost).toBe(1);
  });
});
