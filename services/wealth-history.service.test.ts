import { describe, expect, it } from "vitest";

import type { Asset } from "@/types/asset";

import { getReserveCheck } from "./overview.service";
import { getWealthHistory } from "./wealth-history.service";

const stock: Asset = {
  id: "a",
  assetClass: "stock",
  ticker: "PETR4",
  internationalKind: null,
  operations: [
    { id: "1", date: "2026-11-05", type: "buy", quantity: 10, price: 30 },
    { id: "2", date: "2026-12-02", type: "sell", quantity: 5, price: 35 },
  ],
  manualPrice: null,
  manualDividends: {},
};

const portfolio = {
  cdiRate: 13.65,
  cdiPercent: 115,
  items: [{ id: "r", name: "Caixinha", balances: { "2026-11": 700 } }],
};

describe("getWealthHistory", () => {
  it("mostra os ativos pelo custo no fim de cada mês e a reserva estimada", () => {
    const history = getWealthHistory([stock], portfolio, "2026-12", 3);

    expect(history.map((point) => point.month)).toEqual(["2026-10", "2026-11", "2026-12"]);
    // Antes da primeira compra e do primeiro saldo não há nada.
    expect(history[0]).toMatchObject({ assetsAtCost: 0, reserve: 0, total: 0 });
    // Em novembro: 10 cotas a 30. Em dezembro a venda tira metade do custo, pelo preço médio.
    expect(history[1]).toMatchObject({ assetsAtCost: 300, reserve: 700, total: 1000 });
    expect(history[2].assetsAtCost).toBe(150);
    expect(history[2].reserve).toBeGreaterThan(700);
  });
});

describe("getReserveCheck", () => {
  const reserve = {
    saved: 700,
    assetsAtCost: 300,
    fixedMonthly: 500,
    commitmentMonthly: 600,
    savedMonths: 1.4,
    withAssetsMonths: 2,
    commitmentMonths: 1.17,
    commitmentWithAssetsMonths: 1.67,
    hasAnything: true,
  };

  it("diz quanto falta para 6 meses de gastos fixos mais as parcelas", () => {
    // 6 × 600 − 700.
    expect(getReserveCheck(reserve)).toMatchObject({
      floorMonths: 6,
      months: 1.17,
      isOk: false,
      missing: 2900,
      monthly: 600,
      withInstallments: true,
    });
  });

  it("sem parcelas, o piso são só os fixos", () => {
    const fixedOnly = { ...reserve, commitmentMonthly: 500, commitmentMonths: 1.4 };
    expect(getReserveCheck(fixedOnly)).toMatchObject({ missing: 2300, withInstallments: false });
  });

  it("cumpre com 6 meses ou mais guardados", () => {
    expect(getReserveCheck({ ...reserve, saved: 3600, commitmentMonths: 6 })).toMatchObject({ isOk: true, missing: 0 });
  });

  it("não mede sem gastos fixos", () => {
    expect(getReserveCheck({ ...reserve, fixedMonthly: 0, savedMonths: null })).toBeNull();
  });
});
