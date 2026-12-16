import { describe, expect, it } from "vitest";

import { EMPTY_HOUSE } from "@/schemas/house.schema";
import type { House, HouseBill, HousePurchase } from "@/types/house";

import { getBoxes, getHouseMonth, getInvoiceItems, getInvoiceMonth, getWeeks } from "./house-summary.service";

function purchase(id: string, date: string, amount: number, extra: Partial<HousePurchase> = {}): HousePurchase {
  const base = { category: "market", note: "", installments: 1, checkedMonths: [], createdAt: date } as const;
  return { ...base, checkedMonths: [], id, date, amount, ...extra };
}

function bill(id: string, amount: number, extra: Partial<HouseBill> = {}): HouseBill {
  return {
    id,
    flow: "expense",
    name: id,
    parentId: null,
    isVariable: false,
    startMonth: "2026-12",
    endMonth: null,
    amounts: { "2026-12": amount },
    overrides: {},
    createdAt: id,
    ...extra,
  };
}

describe("cartão da casa", () => {
  it("fecha no dia 26", () => {
    expect(getInvoiceMonth("2026-12-26")).toBe("2026-12");
    expect(getInvoiceMonth("2026-12-27")).toBe("2027-01");
  });

  it("repete a compra parcelada nas faturas seguintes", () => {
    const list = [purchase("a", "2026-11-28", 24, { category: "installment", installments: 2 })];
    expect(getInvoiceItems(list, "2026-12")[0]?.number).toBe(1);
    expect(getInvoiceItems(list, "2027-01")[0]?.number).toBe(2);
    expect(getInvoiceItems(list, "2027-02")).toHaveLength(0);
  });

  it("junta o começo curto da fatura à primeira semana", () => {
    const weeks = getWeeks([purchase("a", "2026-11-27", 10)], "2026-12", "2026-12-16");
    expect(weeks.map((week) => [week.start, week.end])).toEqual([
      ["2026-11-27", "2026-12-05"],
      ["2026-12-06", "2026-12-12"],
      ["2026-12-13", "2026-12-19"],
      ["2026-12-20", "2026-12-26"],
    ]);
    expect(weeks[0]?.spent).toBe(10);
    expect(weeks[2]?.status).toBe("current");
  });
});

describe("divisão do mês", () => {
  const house: House = {
    ...EMPTY_HOUSE,
    bills: [
      bill("emprestimo", 837.88),
      bill("pai", 0),
      bill("seguro", 151.94, { parentId: "pai" }),
      bill("spotify", 31.9, { parentId: "pai" }),
      bill("luz", 0, { isVariable: true, amounts: {} }),
      bill("inss", 500, { flow: "income" }),
    ],
    purchases: [purchase("a", "2026-12-01", 100)],
    boxes: [
      {
        id: "saude",
        name: "Saúde",
        openingBalance: 1000,
        target: null,
        coversBillId: "emprestimo",
        entries: [{ id: "1", month: "2026-12", date: "2026-12-02", amount: 50 }],
        createdAt: "1",
      },
    ],
  };

  it("soma contas, fatura e caixinhas, abate as entradas e divide por dois", () => {
    const month = getHouseMonth(house, "2026-12");
    expect(month.total).toBe(1171.72);
    expect(month.net).toBe(671.72);
    expect(month.share).toBe(335.86);
    expect(month.expenses.find((line) => line.bill.id === "pai")?.value).toBe(183.84);
    expect(month.expenses.find((line) => line.bill.id === "luz")?.value).toBeNull();
  });

  it("não conta o saldo inicial como guardado e diz quantos meses cobre", () => {
    const [box] = getBoxes(house, "2026-12");
    expect(box?.balance).toBe(1050);
    expect(box?.coveredMonths).toBeCloseTo(1050 / 837.88);
  });
});
