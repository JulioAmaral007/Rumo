import { describe, expect, it } from "vitest";

import type { Asset } from "@/types/asset";
import type { WealthPoint } from "@/types/portfolio-analysis";

import { getReserveCheck } from "./overview.service";
import { countWealthMonths, filterWealth, getKindValue, getWealthGrowth, getWealthHistory, trimWealthHistory } from "./wealth-history.service";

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

  it("separa por classe, e as classes com a reserva somam o total", () => {
    const fund: Asset = {
      ...stock,
      id: "b",
      assetClass: "fii",
      ticker: "MXRF11",
      operations: [{ id: "3", date: "2026-12-10", type: "buy", quantity: 20, price: 10 }],
    };
    const [november, december] = getWealthHistory([stock, { ...stock, id: "c", ticker: "VALE3" }, fund], portfolio, "2026-12", 2);

    expect(november.classes).toEqual({ stock: 600 });
    expect(december.classes).toEqual({ stock: 300, fii: 200 });
    expect(getKindValue(november, "fii")).toBe(0);
    const parts = (["stock", "fii", "reserve"] as const).map((kind) => getKindValue(december, kind));
    expect(parts.reduce((sum, value) => sum + value, 0)).toBeCloseTo(december.total);
  });
});

describe("filterWealth", () => {
  const totalOf = (filter: "all" | "reserve" | "stock" | "fii") => {
    const picked = filterWealth([stock], portfolio, filter);
    return getWealthHistory(picked.assets, picked.portfolio, "2026-11", 1)[0].total;
  };

  it("deixa só o tipo escolhido, e as partes somam o todo", () => {
    expect(totalOf("stock")).toBe(300);
    expect(totalOf("reserve")).toBe(700);
    expect(totalOf("fii")).toBe(0);
    expect(totalOf("all")).toBe(1000);
  });
});

describe("countWealthMonths", () => {
  it("conta da primeira compra ou saldo até o mês, com os dois dentro", () => {
    expect(countWealthMonths([stock], portfolio, "2026-12")).toBe(2);
    expect(countWealthMonths([stock], portfolio, "2026-11")).toBe(1);
    expect(countWealthMonths([stock], portfolio, "2026-10")).toBe(0);
    expect(countWealthMonths([], { ...portfolio, items: [] }, "2026-12")).toBe(0);
    expect(countWealthMonths([stock], portfolio, "2040-12")).toBe(60);
  });
});

/** Meses seguidos a partir de janeiro, cada um com [ativos, reserva]. */
const pointsOf = (...values: [number, number][]): WealthPoint[] =>
  values.map(([assetsAtCost, reserve], index) => ({
    month: `2026-${String(index + 1).padStart(2, "0")}`,
    assetsAtCost,
    classes: {},
    reserve,
    total: assetsAtCost + reserve,
  }));

describe("trimWealthHistory", () => {
  it("tira os meses vazios do começo, mas deixa ao menos seis", () => {
    const empty: [number, number][] = [[0, 0], [0, 0], [0, 0]];
    expect(trimWealthHistory(pointsOf(...empty, [1, 0], [2, 0], [3, 0], [4, 0], [5, 0], [6, 0]))).toHaveLength(6);
    expect(trimWealthHistory(pointsOf(...empty, ...empty, [1, 0], [2, 0]))).toHaveLength(6);
    expect(trimWealthHistory(pointsOf([0, 0], [1, 0]))).toHaveLength(2);
  });

  it("sem nenhum valor não há o que mostrar", () => {
    expect(trimWealthHistory(pointsOf([0, 0], [0, 0]))).toEqual([]);
  });
});

describe("getWealthGrowth", () => {
  it("conta do primeiro mês com valor até o último", () => {
    expect(getWealthGrowth(pointsOf([0, 0], [100, 0], [250, 0]))).toEqual({ from: "2026-02", amount: 150, reserveStart: null });
    expect(getWealthGrowth(pointsOf([100, 900], [50, 900]))).toEqual({ from: "2026-01", amount: -50, reserveStart: null });
  });

  it("a reserva informada no meio do período não conta como dinheiro juntado", () => {
    expect(getWealthGrowth(pointsOf([100, 0], [200, 5000], [300, 5050]))).toEqual({
      from: "2026-02",
      amount: 150,
      reserveStart: "2026-02",
    });
  });

  it("com um mês só para olhar não há comparação", () => {
    expect(getWealthGrowth(pointsOf([100, 0], [200, 5000]))).toEqual({ from: null, amount: 0, reserveStart: "2026-02" });
    expect(getWealthGrowth([])).toEqual({ from: null, amount: 0, reserveStart: null });
  });
});

describe("getReserveCheck", () => {
  const reserve = {
    saved: 700,
    assetsAtCost: 300,
    fixedMonthly: 500,
    monthlyDeposit: 0,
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
