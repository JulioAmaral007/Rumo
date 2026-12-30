import { describe, expect, it } from "vitest";

import type { MonthBalance } from "@/types/income";
import type { Reserve } from "@/types/overview";

import { getSurplusPlan } from "./surplus.service";

const balanceOf = (value: number, month = "2026-12"): MonthBalance => ({
  month,
  income: 3000,
  earned: 3000,
  expenses: 3000 - value,
  balance: value,
});

const reserveOf = (saved: number, fixedMonthly = 1000): Reserve => ({
  saved,
  assetsAtCost: 0,
  fixedMonthly,
  commitmentMonthly: fixedMonthly,
  savedMonths: fixedMonthly > 0 ? saved / fixedMonthly : null,
  withAssetsMonths: fixedMonthly > 0 ? saved / fixedMonthly : null,
  commitmentMonths: fixedMonthly > 0 ? saved / fixedMonthly : null,
  commitmentWithAssetsMonths: fixedMonthly > 0 ? saved / fixedMonthly : null,
  hasAnything: saved > 0,
});

const planOf = (surplus: number, reserve: Reserve, upcoming: MonthBalance[] = [], singles = 0) =>
  getSurplusPlan({ balance: balanceOf(surplus), close: null, reserve, singles, upcoming, hourlyRate: 24 });

const amounts = (plan: ReturnType<typeof planOf>) =>
  Object.fromEntries((plan?.shares ?? []).map((share) => [share.bucket, share.amount]));

describe("getSurplusPlan", () => {
  it("puts 80% in the reserve and leaves the rest free until the reserve is full", () => {
    const empty = planOf(1000, reserveOf(0));

    expect(empty?.stage).toBe("building");
    expect(amounts(empty)).toEqual({ reserve: 800, free: 200 });
    expect(empty?.monthsToGoal).toBe(4);
    expect(amounts(planOf(1000, reserveOf(2000)))).toEqual({ reserve: 800, free: 200 });
  });

  it("uses the same split without fixed expenses to measure the reserve", () => {
    expect(amounts(planOf(1000, reserveOf(500, 0)))).toEqual({ reserve: 800, free: 200 });
  });

  it("stops feeding a full reserve", () => {
    const plan = planOf(1000, reserveOf(6000));

    expect(plan?.stage).toBe("ready");
    expect(amounts(plan)).toEqual({ invest: 500, buffer: 300, free: 200 });
    expect(plan?.monthsToGoal).toBeNull();
  });

  it("shows the next reserve goal: 3, then 6, then 12 months", () => {
    const goalOf = (saved: number) => planOf(1000, reserveOf(saved))?.reserveGoal;

    expect(goalOf(2999)).toEqual({ months: 3, amount: 3000, isReached: false });
    expect(goalOf(3000)).toEqual({ months: 6, amount: 6000, isReached: false });
    expect(goalOf(6000)).toEqual({ months: 12, amount: 12000, isReached: false });
    expect(goalOf(12000)).toEqual({ months: 12, amount: 12000, isReached: true });
    expect(planOf(1000, reserveOf(500, 0))?.reserveGoal).toBeNull();
  });

  it("counts the installments in the reserve goal and stage", () => {
    const reserve = { ...reserveOf(6000), commitmentMonthly: 1500, commitmentMonths: 4 };
    const plan = planOf(1000, reserve);

    expect(plan?.stage).toBe("building");
    expect(plan?.reserveGoal).toEqual({ months: 6, amount: 9000, isReached: false });
  });

  it("sends to investments what the reserve doesn't need", () => {
    const plan = planOf(1000, reserveOf(5800));

    expect(amounts(plan)).toEqual({ reserve: 200, invest: 600, free: 200 });
  });

  it("adds up to the surplus to the cent", () => {
    const plan = planOf(333.33, reserveOf(2000));
    const total = plan?.shares.reduce((sum, share) => sum + Math.round(share.amount * 100), 0);

    expect(total).toBe(33333);
  });

  it("takes the one-off expenses only from the free slice", () => {
    // 960 restam depois de 40 de avulsos: a sobra é 1000, e só o livre fica menor.
    const plan = planOf(960, reserveOf(2000), [], 40);

    expect(plan).toMatchObject({ surplus: 1000, divisible: 1000, missing: 0 });
    expect(amounts(plan)).toEqual({ reserve: 800, free: 160 });
    expect(plan?.shares.find((share) => share.bucket === "free")).toMatchObject({ percent: 20, usedBySingles: 40 });
  });

  it("takes from the other slices, the reserve last, what the free one can't pay", () => {
    expect(amounts(planOf(600, reserveOf(2000), [], 400))).toEqual({ reserve: 600, free: 0 });
    expect(amounts(planOf(400, reserveOf(6000), [], 600))).toEqual({ invest: 400, buffer: 0, free: 0 });
  });

  it("splits nothing when the one-off expenses pass the surplus, and says how much is missing", () => {
    // Sobram 100 dos fixos e parcelas, contra 220 de avulsos.
    const plan = planOf(-120, reserveOf(0), [], 220);

    expect(plan).toMatchObject({ surplus: 100, shares: [], held: 0, missing: 120, hoursToCover: 5 });
  });

  it("holds back only what is left after the one-off expenses", () => {
    const plan = planOf(100, reserveOf(0), [balanceOf(-400, "2027-01")], 50);

    expect(plan).toMatchObject({ surplus: 150, held: 100, divisible: 50, shares: [] });
  });

  it("holds back what the next months can't pay by themselves", () => {
    const plan = planOf(1000, reserveOf(0), [balanceOf(100, "2027-01"), balanceOf(-400, "2027-02")]);

    expect(plan?.held).toBe(300);
    expect(plan?.heldFor).toBe("2027-02");
    expect(plan?.divisible).toBe(700);
  });

  it("holds nothing when earlier surpluses cover a later shortfall", () => {
    const plan = planOf(1000, reserveOf(0), [balanceOf(500, "2027-01"), balanceOf(-400, "2027-02")]);

    expect(plan?.held).toBe(0);
    expect(plan?.heldFor).toBeNull();
  });

  it("splits nothing when money is missing and says how many hours cover it", () => {
    const plan = planOf(-100, reserveOf(0));

    expect(plan?.shares).toEqual([]);
    expect(plan?.hoursToCover).toBe(5);
  });

  it("uses what was already earned, not the forecast, while part of the salary is still expected", () => {
    // Previsto 3000 − 2000 de gastos = 1000, mas só 2500 entraram: a sobra de agora é 500.
    const balance: MonthBalance = { ...balanceOf(1000), earned: 2500 };
    const plan = getSurplusPlan({ balance, close: null, reserve: reserveOf(0), singles: 0, upcoming: [], hourlyRate: 24 });

    expect(plan?.surplus).toBe(500);
    expect(plan?.divisible).toBe(500);
  });

  it("measures the months to the goal by the forecast surplus, so they don't change along the cycle", () => {
    // 2000 de gastos; o previsto do mês é 3000, então a reserva recebe 80% de 1000. A meta de 3 meses pede 3000.
    const monthsWith = (earned: number | null) =>
      getSurplusPlan({
        balance: { ...balanceOf(1000), earned },
        close: null,
        reserve: reserveOf(0),
        singles: 0,
        upcoming: [],
        hourlyRate: 24,
      })?.monthsToGoal;

    expect([null, 500, 2010, 2500, 3000].map(monthsWith)).toEqual([4, 4, 4, 4, 4]);
  });

  it("counts nothing as earned when no day was logged yet, but the salary is projected", () => {
    const balance: MonthBalance = { ...balanceOf(1000), earned: null };
    const plan = getSurplusPlan({ balance, close: null, reserve: reserveOf(0), singles: 0, upcoming: [], hourlyRate: 24 });

    expect(plan?.surplus).toBe(-2000);
    expect(plan?.shares).toEqual([]);
  });

  it("has nothing to say without a known salary", () => {
    const balance: MonthBalance = { ...balanceOf(0), income: null, earned: null, balance: null };

    expect(getSurplusPlan({ balance, close: null, reserve: reserveOf(0), singles: 0, upcoming: [], hourlyRate: 24 })).toBeNull();
  });
});
