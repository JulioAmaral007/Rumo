import { describe, expect, it } from "vitest";

import type { Asset, AssetClass } from "@/types/asset";

import { summarizeAssets } from "./asset.service";
import { getIslands, getPaceOptions } from "./investment-map.service";

/** Um ativo que custou (e, sem cotação, vale) `value`. */
const make = (assetClass: AssetClass, ticker: string, value: number): Asset => ({
  id: ticker,
  assetClass,
  ticker,
  internationalKind: null,
  operations: [{ id: ticker, date: "2026-11-05", type: "buy", quantity: 1, price: value }],
  manualPrice: null,
  manualDividends: {},
});
const islandsOf = (assets: Asset[], savings: number) => getIslands(summarizeAssets(assets, new Map()), savings);

describe("getIslands", () => {
  it("junta ETFs e exterior, separa o ouro e ordena pelo valor", () => {
    const islands = islandsOf([make("etf", "IVVB11", 50), make("international", "VOO", 30), make("etf", "GOLD11", 20)], 100);
    expect(islands.map(({ id, value, share }) => ({ id, value, share }))).toEqual([
      { id: "reserve", value: 100, share: 0.5 },
      { id: "international", value: 80, share: 0.4 },
      { id: "gold", value: 20, share: 0.1 },
    ]);
    expect(islands[1].assets.map((asset) => asset.ticker)).toEqual(["IVVB11", "VOO"]);
    expect(islandsOf([], 0)).toEqual([]);
  });
});

describe("getPaceOptions", () => {
  it("no ritmo por mês, o de hoje está sempre entre as opções", () => {
    expect(getPaceOptions(0)).toEqual([0, 250, 500, 1000]);
    expect(getPaceOptions(425.28)).toEqual([250, 425.28, 500, 1000]);
    expect(getPaceOptions(500)).toEqual([250, 500, 1000]);
  });
});
