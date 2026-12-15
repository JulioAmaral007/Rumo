import { describe, expect, it } from "vitest";

import { getFinancialFreedom, getFreedomLevels, getTimeToGoal } from "./financial-freedom.service";

describe("getFinancialFreedom", () => {
  it("a 4% a meta é 25 vezes o gasto do ano", () => {
    const result = getFinancialFreedom({ monthly: 3000, netWorth: 0, rate: 0.04 });

    expect(result?.target).toBe(900_000);
    expect(result?.multiple).toBeCloseTo(25, 10);
    expect(result?.share).toBe(0);
    expect(result?.missing).toBe(900_000);
  });

  it("taxa maior pede menos patrimônio", () => {
    const at5 = getFinancialFreedom({ monthly: 3000, netWorth: 0, rate: 0.05 });
    const at6 = getFinancialFreedom({ monthly: 3000, netWorth: 0, rate: 0.06 });

    expect(at5?.target).toBe(720_000);
    expect(at6?.target).toBe(600_000);
  });

  it("mede o patrimônio de hoje contra a meta e diz o que ele já paga por mês", () => {
    const result = getFinancialFreedom({ monthly: 3000, netWorth: 90_000, rate: 0.04 });

    expect(result?.share).toBeCloseTo(0.1, 10);
    expect(result?.missing).toBe(810_000);
    expect(result?.passiveMonthly).toBe(300);
  });

  it("passa de 100% sem esconder o que sobra, e não falta nada", () => {
    const result = getFinancialFreedom({ monthly: 1000, netWorth: 400_000, rate: 0.04 });

    expect(result?.target).toBe(300_000);
    expect(result?.share).toBeCloseTo(4 / 3, 10);
    expect(result?.missing).toBe(0);
    expect(result?.passiveMonthly).toBe(1333.33);
  });

  it("patrimônio negativo conta como zero", () => {
    const result = getFinancialFreedom({ monthly: 3000, netWorth: -50, rate: 0.04 });

    expect(result?.netWorth).toBe(0);
    expect(result?.share).toBe(0);
  });

  it("sem gastos fixos ou sem taxa não há meta", () => {
    expect(getFinancialFreedom({ monthly: 0, netWorth: 1000, rate: 0.04 })).toBeNull();
    expect(getFinancialFreedom({ monthly: 3000, netWorth: 1000, rate: 0 })).toBeNull();
  });
});

describe("getFreedomLevels", () => {
  it("só oferece os níveis que mudam a conta", () => {
    const only = getFreedomLevels({ fixedMonthly: 3000, installmentMonthly: 0, singleAverage: 0 });
    expect(only.map((option) => option.level)).toEqual(["fixed"]);

    const all = getFreedomLevels({ fixedMonthly: 3000, installmentMonthly: 500, singleAverage: 250.5 });
    expect(all.map((option) => option.monthly)).toEqual([3000, 3500, 3750.5]);
  });
});

describe("getTimeToGoal", () => {
  it("já na meta", () => {
    expect(getTimeToGoal({ netWorth: 1000, target: 1000, monthlyContribution: 0, realReturn: 0.05 })).toEqual({
      kind: "reached",
    });
  });

  it("sem patrimônio nem aporte a conta não anda", () => {
    expect(getTimeToGoal({ netWorth: 0, target: 1000, monthlyContribution: 0, realReturn: 0.05 })).toEqual({
      kind: "no-input",
    });
  });

  it("o patrimônio sozinho cresce até a meta", () => {
    // 100 mil a 5% ao ano dobra em cerca de 14,2 anos.
    const result = getTimeToGoal({ netWorth: 100_000, target: 200_000, monthlyContribution: 0, realReturn: 0.05 });
    expect(result).toEqual({ kind: "months", months: 171 });
  });

  it("aportar encurta o prazo", () => {
    const alone = getTimeToGoal({ netWorth: 100_000, target: 200_000, monthlyContribution: 0, realReturn: 0.05 });
    const saving = getTimeToGoal({ netWorth: 100_000, target: 200_000, monthlyContribution: 1000, realReturn: 0.05 });
    if (alone.kind !== "months" || saving.kind !== "months") throw new Error("esperava meses");
    expect(saving.months).toBeLessThan(alone.months);
  });

  it("sem retorno é só dividir o que falta pelo aporte", () => {
    expect(getTimeToGoal({ netWorth: 0, target: 12_000, monthlyContribution: 1000, realReturn: 0 })).toEqual({
      kind: "months",
      months: 12,
    });
  });

  it("passando de 80 anos diz que é longo demais", () => {
    expect(getTimeToGoal({ netWorth: 0, target: 10_000_000, monthlyContribution: 100, realReturn: 0.03 })).toEqual({
      kind: "too-long",
    });
  });
});
