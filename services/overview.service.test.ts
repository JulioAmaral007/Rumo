import { describe, expect, it } from "vitest";

import { addDaysToDate } from "@/lib/month";
import { EMPTY_INCOME } from "@/schemas/income.schema";
import { EMPTY_PORTFOLIO } from "@/schemas/investment.schema";
import { EMPTY_WORKOUT } from "@/schemas/workout.schema";
import type { Asset } from "@/types/asset";
import type { Expense } from "@/types/expense";
import type { Income } from "@/types/income";
import type { Workout } from "@/types/workout";

import { getCycleEarnings } from "./income.service";
import { summarizeMonth } from "./expense.service";
import { getMonthClose, getReserve, getTrainingLink } from "./overview.service";

const TODAY = "2026-12-05";

const fixed = (name: string, amount: number): Expense => ({
  id: name,
  kind: "fixed",
  name,
  startMonth: "2026-11",
  endMonth: null,
  paidMonths: [],
  createdAt: "2026-11-01T00:00:00.000Z",
  updatedAt: "2026-11-01T00:00:00.000Z",
  deletedAt: null,
  amounts: { "2026-11": amount },
  overrides: {},
});

const loggedDay = (income: Income, date: string, minutes: number): void => {
  income.hours[date] = { morning: minutes / 2, afternoon: minutes / 2 };
  income.daily[date] = (minutes / 60) * income.hourlyRate;
};

describe("getMonthClose", () => {
  it("compares the plan, what came in and what was left of a closed cycle", () => {
    const income: Income = { ...EMPTY_INCOME, daily: {}, hours: {} };
    loggedDay(income, "2026-11-02", 480);
    loggedDay(income, "2026-11-03", 480);
    income.daily["2026-11-04"] = 0; // não trabalhei
    income.hours["2026-11-04"] = { morning: 0, afternoon: 0 };

    const earnings = getCycleEarnings(income, "2026-11", TODAY);
    const summary = summarizeMonth([fixed("Aluguel", 300)], "2026-11");
    const close = getMonthClose(earnings, summary, TODAY);

    // 26/10 a 25/11: 23 dias úteis × (R$ 24 × 8h).
    expect(close?.planned).toBe(4416);
    expect(close?.earned).toBe(384);
    expect(close?.difference).toBe(-4032);
    expect(close?.expenses).toBe(300);
    expect(close?.plannedLeft).toBe(4116);
    expect(close?.left).toBe(84);
    expect(close?.daysOff).toBe(1);
    expect(close?.unloggedDays).toBe(20);
    expect(close?.workedDays).toBe(2);
  });

  it("does not close a cycle that is still open, or a past one with no entries", () => {
    const income: Income = { ...EMPTY_INCOME, daily: {}, hours: {} };
    loggedDay(income, "2026-12-01", 480);
    const summary = summarizeMonth([], "2026-12");
    expect(getMonthClose(getCycleEarnings(income, "2026-12", TODAY), summary, TODAY)).toBeNull();
    expect(getMonthClose(getCycleEarnings(EMPTY_INCOME, "2026-10", TODAY), summary, TODAY)).toBeNull();
  });
});

describe("getReserve", () => {
  const asset: Asset = {
    id: "a1",
    assetClass: "stock",
    ticker: "PETR4",
    internationalKind: null,
    operations: [{ id: "o1", date: "2026-11-10", type: "buy", quantity: 10, price: 30 }],
    manualPrice: null,
    manualDividends: {},
  };

  it("counts how many months of fixed expenses the savings cover", () => {
    const portfolio = { ...EMPTY_PORTFOLIO, items: [{ id: "i1", name: "Caixinha", balances: { "2026-12": 6000 } }] };
    const expenses: Expense[] = [
      fixed("Aluguel", 800),
      fixed("Internet", 200),
      {
        id: "p",
        kind: "installment",
        name: "Celular",
        startMonth: "2026-11",
        endMonth: null,
        paidMonths: [],
        createdAt: "2026-11-01T00:00:00.000Z",
        updatedAt: "2026-11-01T00:00:00.000Z",
        deletedAt: null,
        amount: 500,
        installments: 10,
      },
    ];
    const summary = summarizeMonth(expenses, "2026-12");
    const reserve = getReserve(portfolio, [asset], summary, "2026-12");

    expect(reserve.saved).toBe(6000);
    expect(reserve.assetsAtCost).toBe(300);
    expect(reserve.fixedMonthly).toBe(1000);
    expect(reserve.savedMonths).toBe(6);
    expect(reserve.withAssetsMonths).toBe(6.3);
    expect(reserve.commitmentMonthly).toBe(1500);
    expect(reserve.commitmentMonths).toBe(4);
  });

  it("has no months without fixed expenses", () => {
    const reserve = getReserve(EMPTY_PORTFOLIO, [], summarizeMonth([], "2026-12"), "2026-12");
    expect(reserve.savedMonths).toBeNull();
    expect(reserve.hasAnything).toBe(false);
  });
});

describe("getTrainingLink", () => {
  // Hoje é sábado 05/12: a semana corrente começa em 30/11. As semanas completas anteriores começam em 12/10 …
  // 23/11. Em cada uma, os dias treinados e os dias de 8h lançados:
  const weekStarts = ["2026-10-12", "2026-10-19", "2026-10-26", "2026-11-02", "2026-11-09", "2026-11-16", "2026-11-23"];
  const trainingsPerWeek = [1, 1, 2, 4, 4, 5, 5];

  function build(): { income: Income; workout: Workout } {
    const income: Income = { ...EMPTY_INCOME, daily: {}, hours: {} };
    const logs: Workout["logs"] = { "pe-extensora": {} };
    weekStarts.forEach((start, index) => {
      const trainings = trainingsPerWeek[index];
      // Semanas de mais treino têm 4 dias de trabalho; as de menos, 5.
      const workDays = trainings >= 4 ? 4 : 5;
      for (let day = 0; day < workDays; day++) loggedDay(income, addDaysToDate(start, day), 480);
      for (let day = 0; day < trainings; day++) logs["pe-extensora"][addDaysToDate(start, day)] = { kg: 10, reps: 10 };
    });
    return { income, workout: { ...EMPTY_WORKOUT, logs } };
  }

  it("splits the weeks into more and less training and averages the hours worked", () => {
    const { income, workout } = build();
    const link = getTrainingLink(workout, income, TODAY);

    expect(link.weeks).toHaveLength(7);
    expect(link.comparison).toEqual({
      threshold: 4,
      more: { weeks: 4, averageMinutes: 4 * 480 },
      less: { weeks: 3, averageMinutes: 5 * 480 },
    });
  });

  it("waits for enough weeks and ignores the weeks before the first workout", () => {
    const { income, workout } = build();
    // Só treinos a partir de 16/11: as semanas de antes não contam (não havia registro de treino).
    const late: Workout = { ...workout, logs: { "pe-extensora": { "2026-11-16": { kg: 10, reps: 10 } } } };
    const link = getTrainingLink(late, income, TODAY);
    expect(link.weeks.map((week) => week.start)).toEqual(["2026-11-16", "2026-11-23"]);
    expect(link.comparison).toBeNull();
    expect(getTrainingLink(EMPTY_WORKOUT, income, TODAY).hasWorkout).toBe(false);
  });

  it("does not compare when every week had the same training", () => {
    const { income, workout } = build();
    const logs: Workout["logs"] = { "pe-extensora": {} };
    for (const start of weekStarts) logs["pe-extensora"][start] = { kg: 10, reps: 10 };
    expect(getTrainingLink({ ...workout, logs }, income, TODAY).comparison).toBeNull();
  });
});
