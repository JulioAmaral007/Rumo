import { describe, expect, it } from "vitest";

import type { Asset } from "@/types/asset";
import type { ReserveCheck } from "@/types/overview";

import { getAllocationChecks, summarizeAssets } from "./asset.service";
import { getContributionPlan, REFERENCE_AMOUNT } from "./contribution-plan.service";

const stock: Asset = {
  id: "a",
  assetClass: "stock",
  ticker: "PETR4",
  internationalKind: null,
  operations: [{ id: "1", date: "2026-11-05", type: "buy", quantity: 10, price: 30 }],
  manualPrice: null,
  manualDividends: {},
};

// 10 × 33 = 330 de ativos e 700 guardados a CDI: base de 1.030.
const summary = summarizeAssets(
  [stock],
  new Map([["PETR4", { symbol: "PETR4", name: null, price: 33, changePercent: null, time: null }]])
);
const SAVINGS = 700;
const limits = getAllocationChecks(summary, SAVINGS);

const missingReserve: ReserveCheck = { floorMonths: 6, months: 1.4, isOk: false, missing: 2300, fixedMonthly: 500 };

describe("getContributionPlan", () => {
  it("não tem o que medir sem ativos", () => {
    const empty = summarizeAssets([], new Map());
    expect(getContributionPlan({ summary: empty, savings: 0, limits: [], reserveCheck: null, average: 500 })).toBeNull();
  });

  it("usa um valor de exemplo sem histórico de aportes", () => {
    const plan = getContributionPlan({ summary, savings: SAVINGS, limits, reserveCheck: null, average: 0 });
    expect(plan).toMatchObject({ amount: REFERENCE_AMOUNT, isReference: true });
  });

  it("põe tudo na reserva enquanto ela está abaixo do piso e o aporte não chega lá", () => {
    const plan = getContributionPlan({ summary, savings: SAVINGS, limits, reserveCheck: missingReserve, average: 1000 });
    expect(plan?.steps).toHaveLength(1);
    expect(plan?.steps[0]).toMatchObject({ id: "reserve", amount: 1000 });
  });

  it("completa o piso de internacionais e reparte o resto onde há folga, nunca em classe acima do teto", () => {
    const plan = getContributionPlan({ summary, savings: SAVINGS, limits, reserveCheck: null, average: 500 });
    const steps = plan?.steps ?? [];

    // (0,1 × 1.030) ÷ 0,9 = 114,45 para internacionais chegar a 10%.
    expect(steps.find((step) => step.id === "international")?.amount).toBe(114.45);
    // Ações já passam de 30%: não recebem. FIIs não têm nada e têm folga.
    expect(steps.some((step) => step.id === "stock")).toBe(false);
    const fii = steps.find((step) => step.id === "fii");
    expect(fii?.amount).toBe(385.55);
    // 385,55 não cabe num FII só sem passar de 10% do patrimônio.
    expect(fii?.spreadOver).toBeGreaterThan(1);
    expect(steps.reduce((sum, step) => sum + step.amount, 0)).toBeCloseTo(500, 2);
  });

  it("diz quantos aportes levaria voltar ao limite só aportando", () => {
    const plan = getContributionPlan({ summary, savings: SAVINGS, limits, reserveCheck: null, average: 500 });
    // Cada ação: 330 ÷ 0,1 − 1.030 = 2.270, ou 5 aportes de 500.
    expect(plan?.breaches.find((breach) => breach.label === "Cada ação")).toMatchObject({ contribute: 2270, months: 5 });
  });
});
