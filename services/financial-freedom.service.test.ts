import { describe, expect, it } from "vitest";

import { getFinancialFreedom } from "./financial-freedom.service";

describe("getFinancialFreedom", () => {
  it("a 4% a meta é 25 vezes o gasto do ano", () => {
    const result = getFinancialFreedom({ fixedMonthly: 3000, installmentMonthly: 0, netWorth: 0, rate: 0.04 });

    expect(result?.target).toBe(900_000);
    expect(result?.multiple).toBeCloseTo(25, 10);
    expect(result?.share).toBe(0);
    expect(result?.missing).toBe(900_000);
  });

  it("taxa maior pede menos patrimônio", () => {
    const at5 = getFinancialFreedom({ fixedMonthly: 3000, installmentMonthly: 0, netWorth: 0, rate: 0.05 });
    const at6 = getFinancialFreedom({ fixedMonthly: 3000, installmentMonthly: 0, netWorth: 0, rate: 0.06 });

    expect(at5?.target).toBe(720_000);
    expect(at6?.target).toBe(600_000);
  });

  it("mede o patrimônio de hoje contra a meta e diz o que ele já paga por mês", () => {
    const result = getFinancialFreedom({ fixedMonthly: 3000, installmentMonthly: 0, netWorth: 90_000, rate: 0.04 });

    expect(result?.share).toBeCloseTo(0.1, 10);
    expect(result?.missing).toBe(810_000);
    expect(result?.passiveMonthly).toBe(300);
  });

  it("passa de 100% sem esconder o que sobra, e não falta nada", () => {
    const result = getFinancialFreedom({ fixedMonthly: 1000, installmentMonthly: 0, netWorth: 400_000, rate: 0.04 });

    expect(result?.target).toBe(300_000);
    expect(result?.share).toBeCloseTo(4 / 3, 10);
    expect(result?.missing).toBe(0);
    expect(result?.passiveMonthly).toBe(1333.33);
  });

  it("as parcelas ficam fora da meta, mas a conta com elas aparece", () => {
    const result = getFinancialFreedom({ fixedMonthly: 3000, installmentMonthly: 500, netWorth: 0, rate: 0.04 });

    expect(result?.target).toBe(900_000);
    expect(result?.targetWithInstallments).toBe(1_050_000);
  });

  it("sem parcelas não há conta com parcelas", () => {
    expect(
      getFinancialFreedom({ fixedMonthly: 3000, installmentMonthly: 0, netWorth: 0, rate: 0.04 })?.targetWithInstallments
    ).toBeNull();
  });

  it("patrimônio negativo conta como zero", () => {
    const result = getFinancialFreedom({ fixedMonthly: 3000, installmentMonthly: 0, netWorth: -50, rate: 0.04 });

    expect(result?.netWorth).toBe(0);
    expect(result?.share).toBe(0);
  });

  it("sem gastos fixos ou sem taxa não há meta", () => {
    expect(getFinancialFreedom({ fixedMonthly: 0, installmentMonthly: 200, netWorth: 1000, rate: 0.04 })).toBeNull();
    expect(getFinancialFreedom({ fixedMonthly: 3000, installmentMonthly: 0, netWorth: 1000, rate: 0 })).toBeNull();
  });
});
