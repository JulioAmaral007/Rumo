import { describe, expect, it } from "vitest";

import type { Asset, AssetClass } from "@/types/asset";

import { summarizeAssets } from "./asset.service";
import { getMixSlices, MAX_SLICES } from "./portfolio-mix.service";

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
const summarize = (assets: Asset[]) => summarizeAssets(assets, new Map());

describe("getMixSlices", () => {
  const summary = summarize([make("fii", "MXRF11", 100), make("fii", "TRXF11", 200), make("stock", "PETR4", 100)]);

  it("por tipo, da maior para a menor, com a reserva junto", () => {
    expect(getMixSlices(summary, 600, "all")).toMatchObject([
      { id: "reserve", value: 600, share: 0.6 },
      { id: "fii", value: 300, share: 0.3, count: 2 },
      { id: "stock", value: 100, share: 0.1 },
    ]);
    expect(getMixSlices(summary, 0, "all").map((slice) => slice.id)).toEqual(["fii", "stock"]);
  });

  it("dentro de um tipo, as fatias são só dele", () => {
    const slices = getMixSlices(summary, 600, "fii");
    expect(slices.map((slice) => slice.ticker)).toEqual(["TRXF11", "MXRF11"]);
    expect(slices[0].share).toBeCloseTo(2 / 3);
    expect(getMixSlices(summary, 600, "crypto")).toEqual([]);
  });

  it("junta as menores quando são muitas, sem perder valor", () => {
    const many = summarize(Array.from({ length: 10 }, (_, index) => make("stock", `ABCD${index}`, 10 + index)));
    const slices = getMixSlices(many, 0, "stock");
    expect(slices).toHaveLength(MAX_SLICES);
    expect(slices.at(-1)).toMatchObject({ kind: "rest", count: 3, value: 33 });
    expect(slices.reduce((sum, slice) => sum + slice.share, 0)).toBeCloseTo(1);
  });
});
