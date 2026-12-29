import { describe, expect, it } from "vitest";

import type { Asset, DividendPayment } from "@/types/asset";
import type { Quote } from "@/types/market";

import { summarizeAssets } from "./asset.service";
import { getPortfolioFigures } from "./portfolio-figures.service";

const TODAY = "2026-12-29";
const asset: Asset = {
  id: "a",
  assetClass: "stock",
  ticker: "PETR4",
  internationalKind: null,
  operations: [
    { id: "1", date: "2026-11-05", type: "buy", quantity: 10, price: 30 },
    { id: "2", date: "2026-12-02", type: "sell", quantity: 5, price: 34 },
  ],
  manualPrice: null,
  manualDividends: {},
};
const quote: Quote = { symbol: "PETR4", name: null, price: 33, changePercent: null, time: null, source: "brapi" };
const summary = summarizeAssets([asset], new Map([["PETR4", quote]]));
const paid = (amount: number, month: string): DividendPayment => ({
  assetId: "a", ticker: "PETR4", label: null, amount, detail: null, paymentDate: null, month, upcoming: month > "2026-12",
});
const base = { assets: [asset], summary, savings: 850, payments: [], cdiRate: 13.65, today: TODAY };

describe("getPortfolioFigures", () => {
  it("separa o ganho de preço dos proventos", () => {
    const figures = getPortfolioFigures({ ...base, payments: [paid(12, "2026-12"), paid(5, "2025-06"), paid(9, "2027-01")] });
    // 5 ações a 33 mais a reserva; custaram 150.
    expect(figures).toMatchObject({ netWorth: 1015, invested: 1000 });
    // 15 do que ainda se tem e 20 da venda. O provento de 2027 ainda não entrou, e o de 2025 está fora dos 12 meses.
    expect(figures).toMatchObject({ capitalGain: 35, dividends: 17, profit: 52, yearDividends: 12 });
    expect(figures.returnShare).toBeCloseTo(52 / 300);
    expect(figures.annualReturn).toBeNull();
  });

  it("sem nada, tudo é zero", () => {
    const empty = getPortfolioFigures({ ...base, assets: [], summary: summarizeAssets([], new Map()), savings: 0 });
    expect(empty).toMatchObject({ netWorth: 0, invested: 0, profit: 0, returnShare: 0, annualReturn: null });
  });
});
