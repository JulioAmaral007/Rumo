import { describe, expect, it } from "vitest";

import {
  getBiggestBillInsight,
  getCoveredDays,
  getFinancialFreedom,
  getFreedomLadder,
  getCurrentStandard,
  getTimeToGoal,
} from "./financial-freedom.service";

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

describe("getCurrentStandard", () => {
  it("soma fixos, parcelas e a média de avulsos", () => {
    expect(getCurrentStandard({ fixedMonthly: 3000, installmentMonthly: 500, singleAverage: 250.5 })).toBe(3750.5);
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

describe("getCoveredDays", () => {
  it("converte a fatia da meta em dias de um ano de 364", () => {
    expect(getCoveredDays(0.5)).toBe(182);
    expect(getCoveredDays(2)).toBe(364);
    expect(getCoveredDays(-1)).toBe(0);
  });
});

describe("getFreedomLadder", () => {
  const bills = [
    { id: "c", name: "Casa", monthly: 2000 },
    { id: "a", name: "Vivo", monthly: 35 },
    { id: "b", name: "Saúde", monthly: 100 },
  ];
  const base = { bills, rate: 0.04, monthlyContribution: 400, realReturn: 0.05 };

  it("ordena das menores às maiores e soma a meta degrau a degrau", () => {
    const steps = getFreedomLadder({ ...base, netWorth: 5000 });
    expect(steps.map((step) => step.name)).toEqual(["Vivo", "Saúde", "Casa"]);
    expect(steps[0].target).toBe(10500);
    expect(steps[1].target).toBe(40500);
    expect(steps[2].target).toBe(640500);
  });

  it("marca como atual só o primeiro degrau não alcançado", () => {
    const steps = getFreedomLadder({ ...base, netWorth: 12000 });
    expect(steps.map((step) => step.isReached)).toEqual([true, false, false]);
    expect(steps.map((step) => step.isCurrent)).toEqual([false, true, false]);
    expect(steps[0].time).toEqual({ kind: "reached" });
  });

  it("termina na renda desejada, que não soma às contas", () => {
    const steps = getFreedomLadder({ ...base, netWorth: 0, goal: 5000 });
    expect(steps.map((step) => step.isGoal)).toEqual([false, false, false, true]);
    expect(steps[3].target).toBe(1_500_000);
  });

  it("não cria o degrau da meta quando as contas já passam dela", () => {
    const steps = getFreedomLadder({ ...base, netWorth: 0, goal: 2000 });
    expect(steps.some((step) => step.isGoal)).toBe(false);
  });

  it("ignora contas sem valor", () => {
    const steps = getFreedomLadder({
      ...base,
      bills: [...bills, { id: "z", name: "Zero", monthly: 0 }],
      netWorth: 0,
    });
    expect(steps).toHaveLength(3);
  });
});

describe("getBiggestBillInsight", () => {
  const input = { netWorth: 5000, monthlyContribution: 400, realReturn: 0.05 };
  const ladder = (bills: { id: string; name: string; monthly: number }[]) =>
    getFreedomLadder({ bills, netWorth: 5000, rate: 0.04, monthlyContribution: 400, realReturn: 0.05 });

  it("aponta a conta que passa de metade da meta e a meta sem ela", () => {
    const insight = getBiggestBillInsight(
      ladder([
        { id: "a", name: "Vivo", monthly: 100 },
        { id: "c", name: "Casa", monthly: 900 },
      ]),
      input,
    );
    expect(insight?.name).toBe("Casa");
    expect(insight?.share).toBeCloseTo(0.9);
    expect(insight?.targetWithout).toBe(30000);
  });

  it("não diz nada quando as contas são parecidas ou há uma só", () => {
    const even = ladder([
      { id: "a", name: "A", monthly: 500 },
      { id: "b", name: "B", monthly: 500 },
    ]);
    expect(getBiggestBillInsight(even, input)).toBeNull();
    expect(getBiggestBillInsight(ladder([{ id: "a", name: "A", monthly: 500 }]), input)).toBeNull();
  });
});
