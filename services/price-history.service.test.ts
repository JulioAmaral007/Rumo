import { describe, expect, it, vi } from "vitest";

import type { Asset, DividendPayment } from "@/types/asset";

import { getPerformance } from "./asset-performance.service";
import { summarizeAssets } from "./asset.service";
import { getGainHistory, getMarketPrices, mergeDayPrices } from "./price-history.service";

// O `dataStore` recebe `fetchAppData` ao ser criado; aqui nada é carregado nem gravado.
vi.mock("@/repositories/database", () => ({ fetchAppData: vi.fn() }));

const TODAY = "2026-12-10";
const asset: Asset = {
  id: "a",
  assetClass: "stock",
  ticker: "PETR4",
  internationalKind: null,
  operations: [
    { id: "1", date: "2026-12-01", type: "buy", quantity: 10, price: 30 },
    { id: "2", date: "2026-12-04", type: "sell", quantity: 4, price: 40 },
  ],
  manualPrice: null,
  manualDividends: {},
};
const dividend: DividendPayment = {
  assetId: "a",
  ticker: "PETR4",
  label: "DIVIDENDO",
  amount: 12,
  detail: null,
  paymentDate: "2026-12-05",
  month: "2026-12",
  upcoming: false,
};
const quoted = (price: number) => new Map([["PETR4", { symbol: "PETR4", name: null, price, changePercent: null, time: null, source: "brapi" as const }]]);

describe("getMarketPrices", () => {
  it("leva só o que tem preço de mercado", () => {
    expect(getMarketPrices(summarizeAssets([asset], quoted(33)))).toEqual({ PETR4: 33 });
    expect(getMarketPrices(summarizeAssets([asset], new Map()))).toEqual({});
  });
});

describe("mergeDayPrices", () => {
  it("só grava quando algo mudou, sem perder o que já havia no dia", () => {
    const history = { [TODAY]: { PETR4: 33, VALE3: 60 } };
    expect(mergeDayPrices(history, TODAY, { PETR4: 33 })).toBeNull();
    expect(mergeDayPrices(history, TODAY, {})).toBeNull();
    expect(mergeDayPrices(history, TODAY, { PETR4: 34 })).toEqual({ PETR4: 34, VALE3: 60 });
    expect(mergeDayPrices(history, "2026-12-11", { PETR4: 34 })).toEqual({ PETR4: 34 });
  });
});

describe("getGainHistory", () => {
  it("em cada dia conta a posição, as vendas e os proventos até ali", () => {
    const history = { "2026-12-02": { PETR4: 31 }, "2026-12-04": { PETR4: 40 }, "2026-12-08": { PETR4: 33 } };
    expect(getGainHistory([asset], [dividend], history, TODAY)).toEqual([
      { date: "2026-12-02", gain: 10 },
      // 6 cotas a 40, mais 160 da venda, menos 300.
      { date: "2026-12-04", gain: 100 },
      // 6 a 33, mais 160 e 12, menos 300: a mesma conta do resultado de hoje.
      { date: "2026-12-08", gain: 70 },
    ]);
    expect(getPerformance([asset], summarizeAssets([asset], quoted(33)), [dividend], 13.65, TODAY).totalGain).toBe(70);
  });

  it("sem preço no dia usa o último guardado, e sem nenhum, o custo", () => {
    const other: Asset = { ...asset, id: "b", ticker: "VALE3", operations: [{ id: "3", date: "2026-12-01", type: "buy", quantity: 1, price: 60 }] };
    const history = { "2026-12-02": { PETR4: 31 }, "2026-12-03": { VALE3: 65 } };
    expect(getGainHistory([asset, other], [], history, TODAY).map((point) => point.gain)).toEqual([10, 15]);
  });

  it("ignora hoje e o que veio antes da primeira compra", () => {
    expect(getGainHistory([asset], [], { "2026-11-20": { PETR4: 29 }, [TODAY]: { PETR4: 33 } }, TODAY)).toEqual([]);
    expect(getGainHistory([], [], { "2026-12-02": { PETR4: 29 } }, TODAY)).toEqual([]);
  });
});
