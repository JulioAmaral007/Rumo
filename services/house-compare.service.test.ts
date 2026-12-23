import { describe, expect, it } from "vitest";

import { EMPTY_HOUSE } from "@/schemas/house.schema";
import type { House, HouseBill, HousePurchase } from "@/types/house";

import { getChanges, getComparisonTable, getHistory, getPace } from "./house-compare.service";

function purchase(id: string, date: string, amount: number): HousePurchase {
  return { id, date, amount, category: "market", note: "", installments: 1, checkedMonths: [], createdAt: date };
}

function variableBill(id: string, overrides: HouseBill["overrides"], parentId: string | null = null): HouseBill {
  return {
    id,
    flow: "expense",
    name: id,
    parentId,
    isVariable: true,
    startMonth: "2026-10",
    endMonth: null,
    amounts: {},
    overrides,
    createdAt: id,
  };
}

const house: House = { ...EMPTY_HOUSE, purchases: [purchase("a", "2026-11-05", 100), purchase("b", "2026-12-01", 150)] };
const NAMES = { market: "Mercado", meat: "Carne", fuel: "Gasolina", installment: "Parcelas", other: "Outros" };

describe("casa mês a mês", () => {
  it("deixa de fora os meses sem nada", () => {
    expect(getHistory(house, "2026-12", 6).map((item) => item.month)).toEqual(["2026-11", "2026-12"]);
  });

  it("mostra o que mudou entre dois meses", () => {
    const [previous, current] = getHistory(house, "2026-12", 2);
    if (!previous || !current) throw new Error("faltam meses");
    expect(getChanges(previous, current, NAMES)).toEqual({
      changes: [{ id: "market", name: "Mercado", delta: 50 }],
      difference: 50,
      missing: [],
    });
  });

  it("não conta como economia a conta que ainda não chegou, simples ou item de outra", () => {
    const bills = [
      variableBill("agua", { "2026-11": 107.86 }),
      variableBill("luz", { "2026-11": 200, "2026-12": 230 }),
      variableBill("apartamento", {}),
      variableBill("gas", { "2026-11": 60 }, "apartamento"),
      variableBill("condominio", { "2026-11": 400, "2026-12": 410 }, "apartamento"),
    ];
    const [previous, current] = getHistory({ ...house, bills }, "2026-12", 2);
    if (!previous || !current) throw new Error("faltam meses");
    const { changes, difference, missing } = getChanges(previous, current, NAMES);
    expect(changes.map(({ id, delta }) => [id, delta])).toEqual([
      ["market", 50],
      ["luz", 30],
      ["apartamento", 10],
    ]);
    expect(difference).toBe(90);
    expect(missing).toEqual([
      { id: "agua", name: "agua", month: "2026-12" },
      { id: "gas", name: "gas", month: "2026-12" },
    ]);
  });

  it("conta como mudança a conta que começou ou terminou de verdade", () => {
    const bills = [
      { ...variableBill("nova", { "2026-12": 80 }), startMonth: "2026-12" },
      { ...variableBill("antiga", { "2026-11": 30 }), endMonth: "2026-11" },
    ];
    const [previous, current] = getHistory({ ...house, bills }, "2026-12", 2);
    if (!previous || !current) throw new Error("faltam meses");
    const { changes, missing } = getChanges(previous, current, NAMES);
    expect(changes.map(({ id, delta }) => [id, delta])).toEqual([
      ["nova", 80],
      ["market", 50],
      ["antiga", -30],
    ]);
    expect(missing).toEqual([]);
  });

  it("projeta o ritmo da fatura aberta", () => {
    const pace = getPace(house, "2026-12", "2026-12-06");
    // Dezembro/2026 é a fatura da transição: 27/11 a 31/12, 35 dias.
    expect([pace.elapsed, pace.days, pace.spent]).toEqual([10, 35, 150]);
    expect(pace.projected).toBe(525);
    expect(pace.perWeekLeft).toBe(518);
    expect(pace.previousAtSameDay).toBe(100);
    expect([pace.canProject, pace.averagePerWeek]).toEqual([true, 105]);
  });

  it("não projeta nos primeiros dias nem infla a média da primeira semana", () => {
    const pace = getPace(house, "2026-12", "2026-12-01");
    expect([pace.elapsed, pace.canProject, pace.averagePerWeek]).toEqual([5, false, 150]);
  });

  it("monta a tabela mês a mês, juntando as contas fixas", () => {
    const fixed = { ...variableBill("internet", {}), isVariable: false, amounts: { "2026-10": 100 } };
    const bills = [fixed, variableBill("agua", { "2026-11": 107.86 }), variableBill("luz", { "2026-11": 200, "2026-12": 230 })];
    const table = getComparisonTable(getHistory({ ...house, bills }, "2026-12", 2), NAMES);
    expect(table.rows.map((item) => [item.id, item.cells, item.difference])).toEqual([
      ["market", [100, 150], 50],
      ["agua", [107.86, "pending"], null],
      ["luz", [200, 230], 30],
      ["fixed", [100, 100], 0],
    ]);
    expect(table.totals).toEqual([507.86, 480]);
    expect(table.totalDifference).toBe(-27.86);
    expect(table.shareDifference).toBe(-13.93);
    expect(table.missing.map((bill) => bill.id)).toEqual(["agua"]);
  });

  it("sem dois meses não há diferença", () => {
    const table = getComparisonTable(getHistory(house, "2026-11", 3), NAMES);
    expect(table.totalDifference).toBeNull();
    expect(table.rows.map((item) => item.difference)).toEqual([null]);
  });
});
