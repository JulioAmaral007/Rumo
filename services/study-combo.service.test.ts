import { describe, expect, it } from "vitest";

import type { SuggestionGroup } from "@/services/suggestion.service";
import type { AssetSummary } from "@/types/asset";

import { getStudyCombos } from "./study-combo.service";

const etfGroup = (prices: number[]): SuggestionGroup => ({
  kind: "etf",
  items: prices.map((price, index) => ({
    suggestion: { kind: "etf", ticker: `ETF${index}11`, name: "ETF", price, dividends: null, eps: null, bvps: null, reason: "r", risks: "r", facts: [], sources: [] },
    position: index + 1,
    isOwned: false,
    ceiling: null,
  })),
});

const fiiGroup: SuggestionGroup = {
  kind: "fii",
  items: [
    {
      suggestion: { kind: "fii", ticker: "AAAA11", name: "FII", price: 10, dividends: 1, reason: "r", risks: "r", facts: [], sources: [] },
      position: 1,
      isOwned: false,
      ceiling: { lowest: { margin: 0.4 } },
    },
  ] as unknown as SuggestionGroup["items"],
};

const summary = { value: 100000, groups: [] } as unknown as AssetSummary;

describe("getStudyCombos", () => {
  it("usa unidades inteiras, sem passar do aporte, equilibrando as partes", () => {
    const [combo] = getStudyCombos({ groups: [fiiGroup, etfGroup([40])], budget: 100, offset: 0, summary, savings: 0 });
    expect(combo.legs.map((leg) => [leg.ticker, leg.units])).toEqual([["AAAA11", 6], ["ETF011", 1]]);
    expect(combo.total).toBe(100);
    expect(combo.leftover).toBe(0);
    expect(combo.warnings).toEqual([]);
  });

  it("pula a opção que não cabe e não monta combo quando nada cabe", () => {
    const [combo] = getStudyCombos({ groups: [fiiGroup, etfGroup([500, 40])], budget: 100, offset: 0, summary, savings: 0 });
    expect(combo.legs[1].ticker).toBe("ETF111");
    expect(getStudyCombos({ groups: [fiiGroup, etfGroup([500])], budget: 100, offset: 0, summary, savings: 0 })).toEqual([]);
  });

  it("avisa quando a compra passa de um limite", () => {
    const small = { value: 100, groups: [] } as unknown as AssetSummary;
    const [combo] = getStudyCombos({ groups: [fiiGroup, etfGroup([40])], budget: 100, offset: 0, summary: small, savings: 0 });
    expect(combo.warnings).toEqual(["Passa do teto de FIIs (15%).", "AAAA11 passaria de 5% do patrimônio."]);
  });
});
