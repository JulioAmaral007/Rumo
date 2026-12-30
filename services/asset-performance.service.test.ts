import { describe, expect, it } from "vitest";

import { addDaysToDate } from "@/lib/month";
import type { Asset, DividendPayment } from "@/types/asset";

import { estimateSaleTax, getPerformance } from "./asset-performance.service";
import { summarizeAssets } from "./asset.service";

const TODAY = "2026-12-09";

const stock: Asset = {
  id: "a",
  assetClass: "stock",
  ticker: "PETR4",
  internationalKind: null,
  operations: [
    { id: "1", date: "2026-01-01", type: "buy", quantity: 10, price: 30 },
    { id: "2", date: "2026-06-01", type: "sell", quantity: 4, price: 40 },
  ],
  manualPrice: null,
  manualDividends: {},
};

const quoted = (price: number) =>
  new Map([["PETR4", { symbol: "PETR4", name: null, price, changePercent: null, time: null, source: "brapi" as const }]]);

const dividend: DividendPayment = {
  assetId: "a",
  ticker: "PETR4",
  label: "DIVIDENDO",
  amount: 12,
  detail: null,
  paymentDate: "2026-05-10",
  month: "2026-05",
  upcoming: false,
};

describe("getPerformance", () => {
  it("soma o valor de hoje, as vendas e os proventos e tira o que foi comprado", () => {
    const summary = summarizeAssets([stock], quoted(33));
    const performance = getPerformance([stock], summary, [dividend], 13.65, TODAY);

    // 6 cotas a 33 = 198, vendeu 160, recebeu 12, comprou 300.
    expect(performance.totalGain).toBe(70);
    expect(performance.dividends).toBe(12);
    expect(performance.bought).toBe(300);
    expect(performance.totalShare).toBeCloseTo(70 / 300);
    expect(performance.firstDate).toBe("2026-01-01");
  });

  it("não conta provento ainda por receber", () => {
    const summary = summarizeAssets([stock], quoted(33));
    const performance = getPerformance([stock], summary, [{ ...dividend, upcoming: true }], 13.65, TODAY);
    expect(performance.dividends).toBe(0);
  });

  it("compara com o CDI nas mesmas datas e anualiza só com prazo longo", () => {
    const summary = summarizeAssets([stock], quoted(33));
    const performance = getPerformance([stock], summary, [], 13.65, TODAY);

    expect(performance.cdiGain).toBeGreaterThan(0);
    expect(performance.difference).toBeCloseTo(performance.totalGain - performance.cdiGain, 1);
    expect(performance.annualReturn).not.toBeNull();

    const recent: Asset = { ...stock, operations: [{ id: "1", date: "2026-11-20", type: "buy", quantity: 10, price: 30 }] };
    const short = getPerformance([recent], summarizeAssets([recent], quoted(33)), [], 13.65, TODAY);
    expect(short.annualReturn).toBeNull();
    expect(short.totalGain).toBe(30);
  });

  it("com o histórico do Banco Central, cada dia rende a taxa que valeu nele", () => {
    const recent: Asset = { ...stock, operations: [{ id: "1", date: "2026-12-07", type: "buy", quantity: 10, price: 100 }] };
    const summary = summarizeAssets([recent], quoted(100));
    const days = [
      { date: "2026-12-07", rate: 0.05 },
      { date: "2026-12-08", rate: 0.1 },
    ];
    const performance = getPerformance([recent], summary, [], 13.65, TODAY, days);
    // R$ 1.000 rendendo 0,05% e 0,1%.
    expect(performance.cdiGain).toBe(1.5);
    expect(performance.usesOfficialCdi).toBe(true);
    expect(getPerformance([recent], summary, [], 13.65, TODAY).usesOfficialCdi).toBe(false);
  });

  it("não inventa nada sem operações", () => {
    const performance = getPerformance([], summarizeAssets([], new Map()), [], 13.65, TODAY);
    expect(performance).toMatchObject({ bought: 0, totalGain: 0, difference: 0, firstDate: null, annualReturn: null });
  });
});

describe("estimateSaleTax", () => {
  it("cobra a alíquota da classe só sobre o lucro, e nada no prejuízo", () => {
    const gain = estimateSaleTax(summarizeAssets([stock], quoted(33)), TODAY);
    // Sobraram 6 cotas a custo 30: lucro de 18, 15%.
    expect(gain.total).toBe(2.7);
    expect(gain.netGain).toBe(15.3);

    const loss = estimateSaleTax(summarizeAssets([stock], quoted(25)), TODAY);
    expect(loss.total).toBe(0);
    expect(loss.netGain).toBe(-30);
  });

  it("usa a tabela regressiva no Tesouro, pelo tempo desde a primeira compra", () => {
    const bond: Asset = {
      id: "t",
      assetClass: "treasury",
      ticker: "Tesouro Selic 2029",
      internationalKind: null,
      operations: [{ id: "1", date: "2026-01-01", type: "buy", quantity: 1, price: 1000 }],
      manualPrice: { price: 1100, date: "2026-12-01" },
      manualDividends: {},
    };
    // 11 meses: 20%.
    expect(estimateSaleTax(summarizeAssets([bond], new Map()), TODAY).total).toBe(20);
  });

  it("troca de alíquota no dia certo: 181, 361 e 721 dias", () => {
    const rateAfter = (days: number, earlier: Asset["operations"] = []) => {
      const bond: Asset = {
        ...stock,
        assetClass: "treasury",
        ticker: "Tesouro Selic 2029",
        operations: [...earlier, { id: "b", date: addDaysToDate(TODAY, -days), type: "buy", quantity: 1, price: 1000 }],
        manualPrice: { price: 1100, date: TODAY },
      };
      return estimateSaleTax(summarizeAssets([bond], new Map()), TODAY).positions[0]?.rate;
    };
    expect([180, 181, 360, 361, 720, 721].map((days) => rateAfter(days))).toEqual([0.225, 0.2, 0.2, 0.175, 0.175, 0.15]);

    // Vendeu tudo e comprou de novo há 8 dias: o prazo é o da compra nova.
    const earlier: Asset["operations"] = [
      { id: "1", date: "2024-01-10", type: "buy", quantity: 1, price: 1000 },
      { id: "2", date: "2024-06-10", type: "sell", quantity: 1, price: 1050 },
    ];
    expect(rateAfter(8, earlier)).toBe(0.225);
  });

  it("não estima imposto de posição sem preço atual", () => {
    expect(estimateSaleTax(summarizeAssets([stock], new Map()), TODAY).total).toBe(0);
  });
});
