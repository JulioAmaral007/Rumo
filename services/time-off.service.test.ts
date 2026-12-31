import { describe, expect, it } from "vitest";

import { EMPTY_PAY_CYCLE } from "@/schemas/pay-cycle.schema";
import { timeOffSchema } from "@/schemas/time-off.schema";
import type { Expense } from "@/types/expense";
import type { Income } from "@/types/income";

import { countWorkDays, getBalance, getCycleEarnings, getCycleHours, getRecovery } from "./income.service";
import { summarizeMonth } from "./expense.service";
import { getNextFreeWorkDay, getTimeOffDates, getTimeOffImpact, getTimeOffPeriods } from "./time-off.service";

const TODAY = "2026-12-08";
/** Um dia normal vale R$ 192. */
const BASE: Income = { hourlyRate: 24, hoursPerDay: 8, daily: {}, hours: {}, payCycle: EMPTY_PAY_CYCLE };
const withDaily = (daily: Income["daily"], hours: Income["hours"] = {}): Income => ({ ...BASE, daily, hours });

const RENT: Expense = {
  id: "rent",
  kind: "fixed",
  name: "Aluguel",
  startMonth: "2026-01",
  endMonth: null,
  paidMonths: [],
  createdAt: "",
  updatedAt: "",
  deletedAt: null,
  amounts: { "2026-01": 1000 },
  overrides: {},
};

describe("folga planejada no salário", () => {
  // O ciclo de dezembro (26/11 a 25/12) tem 21 dias úteis.
  it("sai do plano, do previsto e dos dias a lançar, como um feriado", () => {
    const income = withDaily({ "2026-12-14": 0, "2026-12-15": 0 });
    const earnings = getCycleEarnings(income, "2026-12", TODAY);
    expect(earnings).toMatchObject({ forecast: 19 * 192, plan: 19 * 192, openDays: 19 });
    expect(getCycleHours(earnings.days, 8)).toMatchObject({ planned: 19 * 480, difference: 0 });
    expect(countWorkDays("2026-12", income)).toBe(19);
  });

  it("não é dia perdido, ao contrário de “Não trabalhei”", () => {
    const lostWith = (hours: Income["hours"]) =>
      getRecovery(getCycleEarnings(withDaily({ "2026-12-01": 0 }, hours), "2026-12", TODAY).days).lost;
    expect(lostWith({})).toBe(0);
    expect(lostWith({ "2026-12-01": { morning: 0, afternoon: 0 } })).toBe(192);
  });

  it("não conta como lançamento: o mês segue sem ganho e, se passou, sem salário conhecido", () => {
    const balanceOf = (income: Income, month: string) => getBalance(income, summarizeMonth([], month), TODAY);
    expect(balanceOf(withDaily({ "2027-02-01": 0 }), "2027-02").earned).toBeNull();
    expect(balanceOf(withDaily({ "2026-11-03": 0 }), "2026-11").income).toBeNull();
  });
});

describe("começo da janela de folgas", () => {
  it("é o primeiro dia útil livre: pula o lançado, o fim de semana e o feriado", () => {
    expect(getNextFreeWorkDay(withDaily({}), "2026-12-22")).toBe("2026-12-22");
    expect(getNextFreeWorkDay(withDaily({ "2026-12-31": 178 }), "2026-12-31")).toBe("2027-01-04");
  });
});

describe("marcar um período", () => {
  it("só pega dia útil sem lançamento: pula fim de semana, feriado e o que já tem horas", () => {
    const income = withDaily({ "2026-12-22": 192 });
    expect(getTimeOffDates(income, { start: "2026-12-21", end: "2026-12-28" })).toEqual([
      "2026-12-21",
      "2026-12-23",
      "2026-12-24",
      "2026-12-28",
    ]);
  });

  it("separa o custo pelo salário de cada mês", () => {
    // 24/12 ainda é do salário de dezembro; 28/12 já é do de janeiro.
    const impact = getTimeOffImpact(BASE, [RENT], ["2026-12-24", "2026-12-28", "2026-12-29"], TODAY);
    expect(impact.map(({ month, days, cost }) => ({ month, days, cost }))).toEqual([
      { month: "2026-12", days: 1, cost: 192 },
      { month: "2027-01", days: 2, cost: 384 },
    ]);
    expect(impact[0]).toMatchObject({ before: 21 * 192 - 1000, after: 20 * 192 - 1000 });
  });

  it("recusa o fim antes do início", () => {
    expect(timeOffSchema.safeParse({ start: "2026-12-10", end: "2026-12-09" }).success).toBe(false);
    expect(timeOffSchema.safeParse({ start: "2026-12-10", end: "2026-12-10" }).success).toBe(true);
  });
});

describe("folgas marcadas", () => {
  it("junta o que só tem fim de semana ou feriado no meio e ignora o que passou ou foi “Não trabalhei”", () => {
    const income = withDaily(
      { "2026-12-01": 0, "2026-12-10": 0, "2026-12-24": 0, "2026-12-28": 0, "2026-12-30": 0 },
      { "2026-12-10": { morning: 0, afternoon: 0 } }
    );
    expect(getTimeOffPeriods(income, TODAY)).toEqual([
      { start: "2026-12-24", end: "2026-12-28", dates: ["2026-12-24", "2026-12-28"] },
      { start: "2026-12-30", end: "2026-12-30", dates: ["2026-12-30"] },
    ]);
  });
});
