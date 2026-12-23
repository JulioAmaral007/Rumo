import { describe, expect, it } from "vitest";

import { getAssetResultInsight } from "@/services/asset-result.service";
import type { AssetClass, AssetPosition, AssetSummary, PriceSource } from "@/types/asset";

function position(ticker: string, gain: number, assetClass: AssetClass = "fii", priceSource: PriceSource = "quote") {
  const asset = { id: ticker, assetClass, ticker, internationalKind: null, operations: [], manualPrice: null, manualDividends: {} };
  return { asset, gain, priceSource } as unknown as AssetPosition;
}

function summary(positions: AssetPosition[]): AssetSummary {
  return { groups: [{ assetClass: "fii", positions, value: 0, invested: 0 }] } as unknown as AssetSummary;
}

describe("getAssetResultInsight", () => {
  it("destaca quem sozinho responde por mais da metade da queda", () => {
    const insight = getAssetResultInsight(summary([position("TRXF11", -180), position("MXRF11", -40), position("IPCA", 1, "treasury")]));
    expect(insight).toMatchObject({ direction: "down", total: -219, priced: 3, above: 1, below: 2 });
    expect(insight.dominant).toEqual({ ticker: "TRXF11", assetClass: "fii", gain: -180 });
    expect(insight.onlyAbove?.ticker).toBe("IPCA");
  });

  it("não destaca ninguém quando há um só puxando", () => {
    expect(getAssetResultInsight(summary([position("A", -50), position("B", 10)])).dominant).toBeNull();
  });

  it("deixa de fora quem não tem preço atual", () => {
    const insight = getAssetResultInsight(summary([position("A", 0, "crypto", "cost")]));
    expect(insight).toMatchObject({ direction: "even", priced: 0, above: 0, below: 0 });
  });
});
