import { describe, expect, it } from "vitest";

import { EMPTY_PORTFOLIO } from "@/schemas/investment.schema";
import type { Expense } from "@/types/expense";

import { summarizeMonth } from "./expense.service";
import { getReserve } from "./overview.service";
import {
  getFixedCosts,
  getFixedCostTotal,
  getMonthsToSave,
  getReserveDeposit,
  isReserveExpense,
} from "./reserve-expense.service";

const MONTH = "2027-01";

const base = {
  startMonth: MONTH,
  endMonth: null,
  paidMonths: [],
  createdAt: "2027-01-01T00:00:00.000Z",
  updatedAt: "2027-01-01T00:00:00.000Z",
  deletedAt: null,
};

const fixed = (name: string, amount: number): Expense => ({
  ...base,
  id: name,
  kind: "fixed",
  name,
  amounts: { [MONTH]: amount },
  overrides: {},
});

const single = (name: string, amount: number): Expense => ({ ...base, id: name, kind: "single", name, amount });

describe("isReserveExpense", () => {
  it("recognises the fixed expense by its name, whatever the case and accents", () => {
    expect(["Reserva", " reserva ", "Reserva de emergência"].map((name) => isReserveExpense(fixed(name, 500)))).toEqual([
      true,
      true,
      true,
    ]);
  });

  it("leaves other names and kinds alone", () => {
    expect(isReserveExpense(fixed("Reserva do hotel", 500))).toBe(false);
    expect(isReserveExpense(single("Reserva", 500))).toBe(false);
  });
});

describe("getMonthsToSave", () => {
  it("rounds up to whole months and says nothing without a pace or with the goal reached", () => {
    expect(getMonthsToSave(3000, 500)).toBe(6);
    expect(getMonthsToSave(3000.01, 500)).toBe(7);
    expect(getMonthsToSave(3000, 0)).toBeNull();
    expect(getMonthsToSave(0, 500)).toBeNull();
  });
});

describe("fixed costs without the reserve", () => {
  const summary = summarizeMonth([fixed("Aluguel", 1000), fixed("Reserva", 500)], MONTH);

  it("keeps the reserve in what leaves the salary, but not in what a month costs", () => {
    expect(summary.fixedTotal).toBe(1500);
    expect(getReserveDeposit(summary)).toBe(500);
    expect(getFixedCostTotal(summary)).toBe(1000);
    expect(getFixedCosts(summary).map(({ expense }) => expense.name)).toEqual(["Aluguel"]);
  });

  it("doesn't raise the reserve goal", () => {
    expect(getReserve(EMPTY_PORTFOLIO, [], summary, MONTH)).toMatchObject({
      fixedMonthly: 1000,
      commitmentMonthly: 1000,
      monthlyDeposit: 500,
    });
  });
});
