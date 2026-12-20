import { describe, expect, it } from "vitest";

import { EMPTY_HOUSE } from "@/schemas/house.schema";
import type { House, HouseBill, HousePurchase } from "@/types/house";

import {
  getBoxes,
  getCardTotals,
  getHouseMonth,
  getInvoiceCycle,
  getInvoiceItems,
  getInvoiceMonth,
  getWeekBudgets,
  getWeekLimits,
  getWeeks,
} from "./house-summary.service";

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
  it("até novembro/2026 fecha no dia 26", () => {
    expect(getInvoiceCycle("2026-11")).toEqual({ start: "2026-10-27", end: "2026-11-26" });
    expect(getInvoiceMonth("2026-11-26")).toBe("2026-11");
    expect(getInvoiceMonth("2026-11-27")).toBe("2026-12");
  });

  it("dezembro/2026 vai de 27/11 a 31/12: as compras do fim de novembro continuam nele", () => {
    expect(getInvoiceCycle("2026-12")).toEqual({ start: "2026-11-27", end: "2026-12-31" });
    expect(getInvoiceMonth("2026-11-30")).toBe("2026-12");
    expect(getInvoiceMonth("2026-12-27")).toBe("2026-12");
    expect(getInvoiceMonth("2026-12-31")).toBe("2026-12");
  });

  it("de janeiro/2027 em diante, a fatura é o mês do calendário", () => {
    expect(getInvoiceCycle("2027-01")).toEqual({ start: "2027-01-01", end: "2027-01-31" });
    expect(getInvoiceCycle("2027-02")).toEqual({ start: "2027-02-01", end: "2027-02-28" });
    expect(getInvoiceMonth("2027-01-01")).toBe("2027-01");
    expect(getInvoiceMonth("2027-01-31")).toBe("2027-01");
    expect(getInvoiceMonth("2028-02-29")).toBe("2028-02");
  });

  it("repete a compra parcelada nas faturas seguintes", () => {
    const list = [purchase("a", "2026-11-28", 24, { category: "installment", installments: 2 })];
    expect(getInvoiceItems(list, "2026-12")[0]?.number).toBe(1);
    expect(getInvoiceItems(list, "2027-01")[0]?.number).toBe(2);
    expect(getInvoiceItems(list, "2027-02")).toHaveLength(0);
  });

  it("soma o que foi conferido em cada cartão e deixa à parte o que falta conferir", () => {
    const list = [
      purchase("rosa", "2026-12-02", 100, { note: "[0] padaria", checkedMonths: ["2026-12"] }),
      purchase("verde", "2026-12-03", 50.5, { note: "[1]", checkedMonths: ["2026-12"] }),
      // Conferida sem marca: o check desenha verde, então é do cartão da segunda pessoa.
      purchase("sem-marca", "2026-12-04", 20, { checkedMonths: ["2026-12"] }),
      purchase("aberta", "2026-12-05", 30),
      purchase("parcela", "2026-11-28", 12, { category: "installment", installments: 3, note: "[0] tv", checkedMonths: ["2026-12"] }),
    ];
    expect(getCardTotals(getInvoiceItems(list, "2026-12"))).toEqual({
      byCard: [112, 70.5],
      unchecked: 30,
      uncheckedCount: 1,
    });
  });

  it("junta o começo curto da fatura à primeira semana", () => {
    const weeks = getWeeks([purchase("a", "2026-11-27", 10)], "2026-12", "2026-12-16");
    expect(weeks.map((week) => [week.start, week.end])).toEqual([
      ["2026-11-27", "2026-12-05"],
      ["2026-12-06", "2026-12-12"],
      ["2026-12-13", "2026-12-19"],
      ["2026-12-20", "2026-12-26"],
      ["2026-12-27", "2026-12-31"],
    ]);
    expect(weeks[0]?.spent).toBe(10);
    expect(weeks[2]?.status).toBe("current");
  });

  it("desconta da semana seguinte o que a anterior passou do limite", () => {
    const weeks = getWeeks(
      [purchase("a", "2026-12-01", 300), purchase("b", "2026-12-07", 150), purchase("c", "2026-12-14", 10)],
      "2026-12",
      "2026-12-16"
    );
    const limits = getWeekLimits(weeks, [200, 200, 200, 200, 200]);
    // Semana 1 passou 100: a 2 fica com 100; gastou 150 (50 acima do ajustado), então a 3 perde 50.
    expect(limits.map((item) => item.limit)).toEqual([200, 100, 150, 200, 200]);
    expect(limits.map((item) => item.carried)).toEqual([0, 100, 50, 0, 0]);
  });

  it("divide a meta de mercado e carne do mês igualmente nas semanas", () => {
    expect(getWeekBudgets({ market: 1000, meat: 500 }, 5, 180)).toEqual([300, 300, 300, 300, 300]);
    // Os centavos da divisão ficam na última semana, para a soma fechar na meta.
    const budgets = getWeekBudgets({ market: 1000, meat: 0 }, 3, 180);
    expect(budgets).toEqual([333.33, 333.33, 333.34]);
    // Sem metas, vale o limite semanal das configurações.
    expect(getWeekBudgets({ market: 0, meat: 0 }, 4, 180)).toEqual([180, 180, 180, 180]);
  });

  it("continua descontando nas semanas seguintes quando o excesso passa de um limite inteiro", () => {
    const weeks = getWeeks([purchase("a", "2026-12-01", 500)], "2026-12", "2026-12-16");
    expect(getWeekLimits(weeks, [200, 200, 200, 200, 200]).map((item) => item.limit)).toEqual([200, 0, 100, 200, 200]);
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
