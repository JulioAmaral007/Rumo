import { describe, expect, it } from "vitest";

import { getMonthSpread, getWorkDates, projectMonths, simulateMonth } from "./landing-simulator.service";

const BASE = { month: "2026-12", hourlyRate: 30, hoursPerDay: 8, monthlyBills: 3180 };

describe("getWorkDates", () => {
  it("leaves weekends and national holidays out", () => {
    expect(getWorkDates("2026-11")).toHaveLength(19);
    expect(getWorkDates("2026-12")).toHaveLength(22);
    expect(getWorkDates("2027-03")).toHaveLength(22);
    expect(getWorkDates("2026-12")).not.toContain("2026-12-25");
  });
});

describe("simulateMonth", () => {
  it("finds the day the bills are paid and what is left", () => {
    const result = simulateMonth(BASE);
    expect(result).toMatchObject({ workDays: 22, daily: 240, income: 5280, surplus: 2100, coverDate: "2026-12-18", daysLeft: 8 });
    expect(result.billsShare).toBeCloseTo(0.602, 3);
  });

  it("covers the bills on the very day they end", () => {
    const result = simulateMonth({ ...BASE, monthlyBills: 480 });
    expect(result).toMatchObject({ coverDate: "2026-12-02", daysLeft: 20 });
  });

  it("says how many hours are missing when the month does not pay the bills", () => {
    const result = simulateMonth({ ...BASE, hourlyRate: 10, monthlyBills: 3000 });
    expect(result).toMatchObject({ surplus: -1240, coverDate: null, daysLeft: 0, missingHours: 124, billsShare: 1 });
  });
});

describe("projectMonths", () => {
  it("drops each installment after its last month", () => {
    const [first, second, third] = projectMonths({
      months: ["2026-12", "2027-01", "2027-02"],
      daily: 240,
      fixed: 2470,
      purchases: [{ name: "curso", amount: 260, months: 2 }],
      oneOff: 150,
    });
    expect(first).toMatchObject({ surplus: 2400, installments: 260, ending: null });
    expect(second).toMatchObject({ surplus: 2070, ending: "curso" });
    expect(third).toMatchObject({ surplus: 2330, installments: 0 });
  });
});

describe("getMonthSpread", () => {
  it("compares the longest and the shortest month", () => {
    expect(getMonthSpread(["2026-11", "2026-12", "2027-01"], 240)).toBe(720);
    expect(getMonthSpread([], 240)).toBe(0);
  });
});
