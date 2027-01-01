import { describe, expect, it } from "vitest";

import { EMPTY_HOUSE } from "@/schemas/house.schema";
import type { House, HouseBill, HousePurchase } from "@/types/house";

import {
  getBoxes,
  getCardTotals,
  getCategoryStatuses,
  getCategoryTotals,
  getHouseMonth,
  getInvoiceCycle,
  getInvoiceItems,
  getInvoiceMonth,
  getFoodMonthStatus,
  getMonthlyFoodBudget,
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

describe("ruas do mapa", () => {
  it("põe cada categoria contra a sua meta e diz só o que passou", () => {
    const items = getInvoiceItems(
      [
        purchase("a", "2027-01-05", 800.1),
        purchase("b", "2027-01-06", 100, { category: "meat" }),
        purchase("c", "2027-01-07", 50, { category: "installment" }),
      ],
      "2027-01"
    );
    const statuses = getCategoryStatuses(getCategoryTotals(items), { goals: { market: 700, meat: 600, fuel: 700 }, weeklyLimit: 40 });

    expect(statuses).toEqual([
      { category: "market", spent: 800.1, goal: 700, over: 100.1 },
      { category: "fuel", spent: 0, goal: 700, over: 0 },
      { category: "meat", spent: 100, goal: 600, over: 0 },
      // A meta de parcelas fica no campo do antigo limite semanal.
      { category: "installment", spent: 50, goal: 40, over: 10 },
      { category: "other", spent: 0, goal: null, over: 0 },
    ]);
  });
});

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
      // Conferida sem marca: o check desenha azul, então é do cartão da segunda pessoa.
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

  it("sobe o limite da semana que passou e divide o resto da meta entre as seguintes", () => {
    const weeks = getWeeks([purchase("a", "2026-12-01", 621)], "2026-12", "2026-12-16");
    const limits = getWeekLimits(weeks, 1300);
    // 1.300 em 5 semanas = 260; a semana 1 gastou 621 e o limite sobe para isso. Sobram 679 para 4 semanas.
    expect(limits.map((item) => item.limit)).toEqual([621, 169.75, 169.75, 169.75, 169.75]);
    expect(limits.map((item) => item.share)).toEqual([260, 169.75, 169.75, 169.75, 169.75]);
    expect(limits[0]?.equal).toBe(260);
    // Dentro da meta do mês, nenhuma semana estoura.
    expect(limits.map((item) => item.over)).toEqual([0, 0, 0, 0, 0]);
  });

  it("refaz a divisão a cada semana que passa da sua parte", () => {
    const weeks = getWeeks(
      [purchase("a", "2026-12-01", 621), purchase("b", "2026-12-07", 300)],
      "2026-12",
      "2026-12-16"
    );
    // Depois de 621 sobram 679; a semana 2 tinha 169,75 e gastou 300, então as 3 últimas dividem 379.
    expect(getWeekLimits(weeks, 1300).map((item) => item.limit)).toEqual([621, 300, 126.33, 126.33, 126.34]);
  });

  it("não devolve às seguintes o que uma semana deixou de gastar", () => {
    const weeks = getWeeks([purchase("a", "2026-12-01", 100)], "2026-12", "2026-12-16");
    expect(getWeekLimits(weeks, 1300).map((item) => item.limit)).toEqual([260, 260, 260, 260, 260]);
  });

  it("zera as semanas que faltam quando a meta do mês já acabou", () => {
    const weeks = getWeeks([purchase("a", "2026-12-01", 2000)], "2026-12", "2026-12-16");
    const limits = getWeekLimits(weeks, 1300);
    expect(limits.map((item) => item.limit)).toEqual([2000, 0, 0, 0, 0]);
    // Só passa do limite o que ultrapassa os 1.300 do mês.
    expect(limits.map((item) => item.over)).toEqual([700, 0, 0, 0, 0]);
  });

  it("resume o mês e a semana de hoje contra a sua parte", () => {
    const weeks = getWeeks(
      [purchase("a", "2026-12-01", 621), purchase("b", "2026-12-14", 100)],
      "2026-12",
      "2026-12-16"
    );
    const limits = getWeekLimits(weeks, 1300);
    const status = getFoodMonthStatus(weeks, limits, 1300);
    expect(status).toMatchObject({ budget: 1300, spent: 721, left: 579, over: 0 });
    // Semana 3 (a de hoje): parte de 169,75, gastou 100, ainda cabem 69,75.
    expect(status.current).toEqual({ number: 3, share: 169.75, spent: 100, left: 69.75, passed: 0, borrowed: 0, over: 0 });
    // A semana 1 passou 361 da parte de 260: veio das seguintes, não é estouro (o mês ainda cabe na meta).
    expect(status.weeks[0]).toMatchObject({ share: 260, left: 0, passed: 361, borrowed: 361, over: 0 });
    expect(status.equal).toBe(260);
  });

  it("não tem semana de hoje quando a fatura já fechou", () => {
    const weeks = getWeeks([purchase("a", "2026-12-01", 1400)], "2026-12", "2027-01-10");
    const status = getFoodMonthStatus(weeks, getWeekLimits(weeks, 1300), 1300);
    expect(status.current).toBeNull();
    expect(status).toMatchObject({ left: 0, over: 100 });
    // Dos 1.140 acima da parte de 260, 1.040 vieram das outras semanas e 100 passaram da meta do mês.
    expect(status.weeks[0]).toMatchObject({ passed: 1140, borrowed: 1040, over: 100 });
  });

  it("usa a meta de mercado e carne como total do mês, ou o limite semanal sem metas", () => {
    expect(getMonthlyFoodBudget({ market: 1000, meat: 500 })).toBe(1500);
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

  it("numa conta com itens, a caixinha cobre a soma deles", () => {
    const boxes = house.boxes.map((item) => ({ ...item, coversBillId: "pai" }));
    const [box] = getBoxes({ ...house, boxes }, "2026-12");
    expect(box?.coveredName).toBe("pai");
    expect(box?.coveredValue).toBe(183.84);
    expect(box?.coveredMonths).toBeCloseTo(1050 / 183.84);
  });
});
