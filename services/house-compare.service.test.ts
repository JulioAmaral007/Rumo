import { describe, expect, it } from "vitest";

import { EMPTY_HOUSE } from "@/schemas/house.schema";
import type { House, HousePurchase } from "@/types/house";

import { getChanges, getHistory, getPace } from "./house-compare.service";

function purchase(id: string, date: string, amount: number): HousePurchase {
  return { id, date, amount, category: "market", note: "", installments: 1, checkedMonths: [], createdAt: date };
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
    expect(getChanges(previous, current, NAMES)).toEqual([{ id: "market", name: "Mercado", delta: 50 }]);
  });

  it("projeta o ritmo da fatura aberta", () => {
    const pace = getPace(house, "2026-12", "2026-12-06");
    // Dezembro/2026 é a fatura da transição: 27/11 a 31/12, 35 dias.
    expect([pace.elapsed, pace.days, pace.spent]).toEqual([10, 35, 150]);
    expect(pace.projected).toBe(525);
    expect(pace.perWeekLeft).toBe(518);
    expect(pace.previousAtSameDay).toBe(100);
  });
});
