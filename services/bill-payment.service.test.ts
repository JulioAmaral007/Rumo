import { beforeEach, describe, expect, it, vi } from "vitest";

import { dataStore } from "@/repositories/data-store";
import { EMPTY_HOUSE } from "@/schemas/house.schema";
import { EMPTY_INCOME } from "@/schemas/income.schema";
import { EMPTY_PORTFOLIO } from "@/schemas/investment.schema";
import { EMPTY_WORKOUT } from "@/schemas/workout.schema";
import type { AppData } from "@/types/app-data";
import type { Expense } from "@/types/expense";

import { setPaid } from "./bill-payment.service";
import { HOUSE_SHARE_ID } from "./house-share.service";
import { getDepositChange } from "./investment.service";

const database = vi.hoisted(() => ({
  fetchAppData: vi.fn(),
  updateExpenses: vi.fn(async () => {}),
  upsertInvestment: vi.fn(async () => {}),
  setHousePaid: vi.fn(async () => {}),
}));

vi.mock("@/repositories/database", () => database);

const TODAY = "2027-01-01";

const fixed = (name: string, amount: number): Expense => ({
  id: name,
  kind: "fixed",
  name,
  startMonth: "2026-12",
  endMonth: null,
  paidMonths: [],
  amounts: { "2026-12": amount },
  overrides: {},
  createdAt: "2026-12-01T00:00:00.000Z",
  updatedAt: "2026-12-01T00:00:00.000Z",
  deletedAt: null,
});

const SAVINGS = { id: "cdb", name: "CDB", balances: { "2026-12": 3000 } };

const balances = () => dataStore.getData().portfolio.items.map((item) => item.balances);
const paidMonths = (id: string) => dataStore.getData().expenses.find((expense) => expense.id === id)?.paidMonths;

beforeEach(async () => {
  vi.clearAllMocks();
  const data: AppData = {
    expenses: [fixed("Aluguel", 1000), fixed("Reserva", 500)],
    income: EMPTY_INCOME,
    portfolio: { ...EMPTY_PORTFOLIO, cdiRate: 0, items: [SAVINGS] },
    assets: [],
    workout: EMPTY_WORKOUT,
    suggestions: {},
    priceHistory: null,
    house: EMPTY_HOUSE,
    linkedHouse: { house: EMPTY_HOUSE, houseId: "casa", person: 1, startMonth: "2026-12" },
  };
  database.fetchAppData.mockResolvedValue(structuredClone(data));
  await dataStore.refresh();
});

describe("marcar a Reserva como paga", () => {
  it("soma o valor no guardado do mês da conta, e desmarcar tira", async () => {
    expect(await setPaid(["Reserva"], "2026-12", true, TODAY)).toBe(500);
    expect(balances()).toEqual([{ "2026-12": 3500 }]);

    expect(await setPaid(["Reserva"], "2026-12", false, TODAY)).toBe(-500);
    expect(balances()).toEqual([{ "2026-12": 3000 }]);
  });

  it("no mês do ciclo de hoje ou num que ainda vem, entra no mês do calendário", async () => {
    // 28/12 já é o ciclo de janeiro, mas o dinheiro guardado é o de dezembro.
    await setPaid(["Reserva"], "2027-01", true, "2026-12-28");
    expect(balances()).toEqual([{ "2026-12": 3500 }]);

    await setPaid(["Reserva"], "2027-03", true, TODAY);
    expect(balances()).toEqual([{ "2026-12": 3500, "2027-01": 4000 }]);
  });

  it("não deposita de novo uma que já estava marcada, nem por outra conta", async () => {
    await setPaid(["Reserva"], "2027-01", true, TODAY);
    expect(await setPaid(["Aluguel", "Reserva"], "2027-01", true, TODAY)).toBe(0);
    expect(balances()).toEqual([{ "2026-12": 3000, "2027-01": 3500 }]);
  });

  it("se o depósito falha, a marca é desfeita no banco", async () => {
    database.upsertInvestment.mockRejectedValueOnce(new Error("sem rede"));
    await expect(setPaid(["Reserva"], "2027-01", true, TODAY)).rejects.toThrow();
    expect(database.updateExpenses).toHaveBeenLastCalledWith([expect.objectContaining({ id: "Reserva", paidMonths: [] })]);
    expect(paidMonths("Reserva")).toEqual([]);
    expect(balances()).toEqual([{ "2026-12": 3000 }]);
  });
});

describe("getDepositChange", () => {
  it("cria o guardado quando não há nenhum e não tem o que desfazer sem ele", () => {
    expect(getDepositChange(EMPTY_PORTFOLIO, 500, "2027-01")).toMatchObject({
      previous: null,
      next: { name: "Reserva", balances: { "2027-01": 500 } },
    });
    expect(getDepositChange(EMPTY_PORTFOLIO, -500, "2027-01")).toBeNull();
  });

  it("vai para o item chamado Reserva e soma também nos valores já informados para depois", () => {
    const reserve = { id: "r", name: "Reserva", balances: { "2026-12": 50, "2027-01": 100, "2027-03": 200 } };
    const change = getDepositChange({ ...EMPTY_PORTFOLIO, items: [SAVINGS, reserve] }, 500, "2027-01");
    expect(change?.next).toEqual({ ...reserve, balances: { "2026-12": 50, "2027-01": 600, "2027-03": 700 } });
  });
});

describe("marcar a parte da casa", () => {
  it("grava o já pagou da pessoa na casa ligada", async () => {
    await setPaid([HOUSE_SHARE_ID], "2026-12", true, TODAY);
    expect(database.setHousePaid).toHaveBeenCalledWith({ month: "2026-12", person: 1, isPaid: true }, expect.anything(), "casa");
    expect(dataStore.getData().linkedHouse?.house.settings.paid["2026-12"]).toEqual([1]);
    expect(database.updateExpenses).not.toHaveBeenCalled();
  });
});
