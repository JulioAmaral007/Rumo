import { describe, expect, it } from "vitest";

import type { Asset, AssetClass } from "@/types/asset";

import { summarizeAssets } from "./asset.service";
import {
  addContribution,
  getContributionOptions,
  getInternationalGap,
  getIslands,
  getPaceOptions,
  getSuggestedIsland,
} from "./investment-map.service";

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

describe("addContribution", () => {
  const islands = islandsOf([make("fii", "MXRF11", 30), make("fii", "VISC11", 10)], 60);

  it("cresce só a ilha escolhida, na proporção dos ativos, sem mudar a ordem", () => {
    const after = addContribution(islands, "fii", 100);
    expect(after.map((island) => island.id)).toEqual(["reserve", "fii"]);
    expect(after[1]).toMatchObject({ value: 140, share: 0.7 });
    expect(after[1].assets.map((asset) => asset.value)).toEqual([105, 35]);
    expect(after[0]).toMatchObject({ value: 60, share: 0.3 });
  });

  it("sem aporte devolve as mesmas ilhas", () => {
    expect(addContribution(islands, "fii", 0)).toBe(islands);
  });
});

describe("getInternationalGap", () => {
  it("o aporte que falta leva exatamente ao piso", () => {
    const islands = islandsOf([make("etf", "IVVB11", 50)], 950);
    const missing = getInternationalGap(islands);
    expect(missing).toBe(55.56);
    expect(getInternationalGap(addContribution(islands, "international", missing))).toBe(0);
  });

  it("sem internacionais no mapa não há o que faltar", () => {
    expect(getInternationalGap(islandsOf([make("fii", "MXRF11", 10)], 90))).toBe(0);
  });
});

describe("getSuggestedIsland", () => {
  it("vai para o piso que falta e, com tudo no lugar, para a maior", () => {
    expect(getSuggestedIsland(islandsOf([make("etf", "IVVB11", 5)], 95), 10)).toBe("international");
    expect(getSuggestedIsland(islandsOf([make("etf", "IVVB11", 50)], 50), 100)).toBe("reserve");
    expect(getSuggestedIsland(islandsOf([make("etf", "IVVB11", 60)], 100), 10)).toBe("reserve");
    expect(getSuggestedIsland([], 10)).toBeNull();
  });
});

describe("opções de aporte", () => {
  it("o que falta e a média entram antes dos valores redondos", () => {
    const islands = islandsOf([make("etf", "IVVB11", 50)], 950);
    expect(getContributionOptions(islands, 0)).toEqual([56, 500, 1000]);
    expect(getContributionOptions(islands, 425.28)).toEqual([56, 425, 500]);
    expect(getContributionOptions(islandsOf([], 100), 0)).toEqual([500, 1000, 2000]);
  });

  it("no ritmo por mês, o de hoje está sempre entre as opções", () => {
    expect(getPaceOptions(0)).toEqual([0, 250, 500, 1000]);
    expect(getPaceOptions(425.28)).toEqual([250, 425.28, 500, 1000]);
    expect(getPaceOptions(500)).toEqual([250, 500, 1000]);
  });
});
