import { describe, expect, it } from "vitest";

import type { Asset, AssetClass } from "@/types/asset";
import type { Suggestion, Suggestions } from "@/types/suggestion";

import { getMonthlyInvestment } from "./monthly-investment.service";

const MONTH = "2026-12";
const CYCLE_END = "2026-12-22";
const common = { reason: "Motivo", risks: "Risco", facts: [], sources: [] };

const priced = (kind: "stock" | "fii" | "etf", ticker: string, price: number, dividends: number | null = null): Suggestion => ({
  ...common,
  kind,
  ticker,
  name: ticker,
  price,
  dividends,
  eps: null,
  bvps: null,
});

const TREASURY: Suggestion = {
  ...common,
  kind: "fixed",
  name: "Tesouro IPCA+ 2032",
  instrument: "Tesouro Direto",
  issuer: "Tesouro Nacional",
  rate: "IPCA + 7,53%",
  maturity: "15/08/2032",
  liquidity: "Diária",
};

const researchOf = (items: Suggestion[], month = MONTH): Suggestions => ({ [month]: { researchedAt: "2026-12-15", items } });

const bought = (ticker: string, assetClass: AssetClass, cost: number, date = "2026-11-10"): Asset => ({
  id: ticker,
  assetClass,
  internationalKind: null,
  ticker,
  operations: [{ id: `${ticker}-1`, type: "buy", date, quantity: 1, price: cost }],
  manualPrice: null,
  manualDividends: {},
});

const investmentOf = (items: Suggestion[], assets: Asset[] = [], amount = 1000, savings = 9000) =>
  getMonthlyInvestment({ month: MONTH, amount, cycleEnd: CYCLE_END, assets, savings, suggestions: researchOf(items) });

const amountsOf = (result: ReturnType<typeof investmentOf>) =>
  Object.fromEntries((result?.picks ?? []).map(({ label, amount }) => [label, amount]));

describe("getMonthlyInvestment", () => {
  it("covers the international floor first, then stocks and FIIs, and never passes the month's amount", () => {
    // Patrimônio já com o aporte: 10.000. Cada papel leva no máximo 40% de 1.000; o último fica com o que restar.
    const result = investmentOf([priced("stock", "AAAA3", 30), priced("fii", "BBBB11", 10), priced("etf", "IVVB11", 100), TREASURY]);

    expect(amountsOf(result)).toEqual({ IVVB11: 400, AAAA3: 390, BBBB11: 210 });
    expect(result?.leftover).toBe(0);
  });

  it("leaves a class that reached its cap alone and sends the rest to the Treasury", () => {
    const full = [bought("XPTO11", "fii", 1600), bought("IVVB11", "etf", 1500), bought("BTC", "crypto", 300)];
    const result = investmentOf([priced("fii", "BBBB11", 10), priced("etf", "IVVB11", 100), TREASURY], full, 1000, 6000);

    expect(amountsOf(result)).toEqual({ "Tesouro IPCA+ 2032": 1000 });
  });

  it("completes crypto only up to its cap", () => {
    expect(amountsOf(investmentOf([TREASURY]))).toEqual({ BTC: 200, "Tesouro IPCA+ 2032": 800 });
  });

  it("skips what is above the price ceiling or too expensive for one unit", () => {
    // Bazin com 6% ao ano: R$ 1 de dividendo paga no máximo cerca de R$ 15.
    const result = investmentOf([priced("stock", "CARA3", 50, 1), priced("stock", "ALTA3", 900), priced("stock", "BOAA3", 40)]);

    expect(result?.picks.map(({ label }) => label)).toContain("BOAA3");
    expect(result?.picks.map(({ label }) => label)).not.toContain("CARA3");
    expect(result?.picks.map(({ label }) => label)).not.toContain("ALTA3");
  });

  it("doesn't use a Brazilian ETF for the international floor", () => {
    expect(amountsOf(investmentOf([priced("etf", "BOVA11", 100), TREASURY]))).not.toHaveProperty("BOVA11");
  });

  it("keeps the same list after the month's picks are bought, once the cycle closed", () => {
    const items = [priced("stock", "AAAA3", 30), TREASURY];
    const after = investmentOf(items, [bought("AAAA3", "stock", 390, "2026-12-30")]);

    expect(after).toEqual(investmentOf(items));
  });

  it("uses the last research when the month's wasn't imported, and nothing without one or without money", () => {
    const input = { amount: 500, cycleEnd: "2027-01-25", assets: [], savings: 0 };

    expect(getMonthlyInvestment({ ...input, month: "2027-01", suggestions: researchOf([TREASURY]) })?.isCurrent).toBe(false);
    expect(getMonthlyInvestment({ ...input, month: "2027-01", suggestions: {} })).toBeNull();
    expect(investmentOf([TREASURY], [], 20)).toBeNull();
  });
});
