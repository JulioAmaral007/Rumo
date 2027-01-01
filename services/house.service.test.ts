import { beforeEach, describe, expect, it, vi } from "vitest";

import { dataStore } from "@/repositories/data-store";
import { EMPTY_HOUSE } from "@/schemas/house.schema";
import { EMPTY_INCOME } from "@/schemas/income.schema";
import { EMPTY_PORTFOLIO } from "@/schemas/investment.schema";
import { EMPTY_WORKOUT } from "@/schemas/workout.schema";
import type { AppData } from "@/types/app-data";
import type { House } from "@/types/house";

import { addBoxEntry, saveBox, saveRules, togglePaid } from "./house.service";

/** O que o app manda ao banco: é o que decide se um celular apaga o lançamento do outro. */
const database = vi.hoisted(() => ({
  fetchAppData: vi.fn(),
  upsertHouseRules: vi.fn(async () => {}),
  setHousePaid: vi.fn(async () => {}),
  insertHouseBox: vi.fn(async () => {}),
  updateHouseBox: vi.fn(async () => {}),
  addHouseBoxEntry: vi.fn(async () => {}),
}));

vi.mock("@/repositories/database", () => database);

const MONTH = "2027-01";
const DETAILS = { name: "IPVA", openingBalance: 0, target: null, coversBillId: null };
const OLD_ENTRY = { id: "antigo", month: "2026-12", date: "2026-12-10", amount: 100 };

const HOUSE: House = {
  ...EMPTY_HOUSE,
  settings: { ...EMPTY_HOUSE.settings, paid: { [MONTH]: [0] } },
  boxes: [{ ...DETAILS, id: "caixa", entries: [OLD_ENTRY], createdAt: "2026-12-01T00:00:00.000Z" }],
};

const currentHouse = () => dataStore.getData().house;

beforeEach(async () => {
  vi.clearAllMocks();
  const data: AppData = {
    expenses: [],
    income: EMPTY_INCOME,
    portfolio: EMPTY_PORTFOLIO,
    assets: [],
    workout: EMPTY_WORKOUT,
    suggestions: {},
    priceHistory: null,
    house: HOUSE,
    linkedHouse: null,
  };
  database.fetchAppData.mockResolvedValue(structuredClone(data));
  await dataStore.refresh();
});

describe("já pagou", () => {
  it("manda só a marca da pessoa, com o estado final", async () => {
    await togglePaid(MONTH, 1);
    expect(database.setHousePaid).toHaveBeenCalledWith(
      { month: MONTH, person: 1, isPaid: true },
      expect.objectContaining({ paid: { [MONTH]: [0, 1] } }),
      null
    );
    expect(currentHouse().settings.paid[MONTH]).toEqual([0, 1]);

    await togglePaid(MONTH, 0);
    expect(database.setHousePaid).toHaveBeenLastCalledWith(
      { month: MONTH, person: 0, isPaid: false },
      expect.anything(),
      null
    );
    expect(currentHouse().settings.paid[MONTH]).toEqual([1]);
  });

  it("salvar os ajustes não manda quem já pagou", async () => {
    const rules = { people: ["Ana", "Bia"] as [string, string], goals: { market: 1, meat: 2, fuel: 3 }, weeklyLimit: 4 };
    await saveRules(rules);
    expect(database.upsertHouseRules).toHaveBeenCalledWith(rules, null);
    expect(currentHouse().settings).toEqual({ ...rules, paid: { [MONTH]: [0] } });
  });
});

describe("caixinhas", () => {
  it("guardar manda só o depósito novo", async () => {
    const deposit = { month: MONTH, date: "2027-01-01", amount: 50 };
    await addBoxEntry({ boxId: "caixa", ...deposit });
    expect(database.addHouseBoxEntry).toHaveBeenCalledWith(
      expect.objectContaining({ id: "caixa" }),
      expect.objectContaining(deposit)
    );
    expect(currentHouse().boxes[0]?.entries).toEqual([OLD_ENTRY, expect.objectContaining(deposit)]);
  });

  it("editar não manda os depósitos", async () => {
    await saveBox({ id: "caixa", ...DETAILS, name: "Natal" });
    expect(database.updateHouseBox).toHaveBeenCalledWith("caixa", { ...DETAILS, name: "Natal" });
    expect(database.insertHouseBox).not.toHaveBeenCalled();
    expect(currentHouse().boxes[0]).toMatchObject({ name: "Natal", entries: [OLD_ENTRY] });
  });

  it("criar grava a caixinha vazia", async () => {
    await saveBox(DETAILS);
    expect(database.insertHouseBox).toHaveBeenCalledWith(expect.objectContaining({ ...DETAILS, entries: [] }), null);
    expect(currentHouse().boxes).toHaveLength(2);
  });
});
