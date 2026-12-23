import { describe, expect, it } from "vitest";

import type { Income, MonthBalance } from "@/types/income";

import { EMPTY_PAY_CYCLE } from "@/schemas/pay-cycle.schema";
import { getCatchUp, getCycleEarnings, getCycleHours, getRecovery, getWorkMinutes, splitSurplus } from "./income.service";

const TODAY = "2026-12-08";
const WORK = { hourlyRate: 24, hoursPerDay: 8, payCycle: EMPTY_PAY_CYCLE };

// Ciclo de dezembro: começa na quinta, 26/11. Um dia normal vale R$ 192.
const daysOf = (daily: Income["daily"]) =>
  getCycleEarnings({ ...WORK, daily, hours: {} }, "2026-12", TODAY).days;
const recoveryOf = (daily: Income["daily"]) => getRecovery(daysOf(daily));
const catchUpOf = (daily: Income["daily"], today = TODAY) =>
  getCatchUp(daysOf(daily), recoveryOf(daily), WORK, today);

describe("recuperação dos dias abaixo do normal", () => {
  it("o excedente cobre do dia mais antigo para o mais novo", () => {
    expect(recoveryOf({ "2026-11-26": 100, "2026-11-27": 0, "2026-11-30": 342 })).toEqual({
      byDate: { "2026-11-26": 92, "2026-11-27": 58 },
      lost: 284,
      recovered: 150,
      surplus: 0,
    });
  });

  it("vale o extra feito antes do dia perdido, e o que passa fica de sobra", () => {
    expect(recoveryOf({ "2026-11-26": 300, "2026-11-27": 150 })).toEqual({
      byDate: { "2026-11-27": 42 },
      lost: 42,
      recovered: 42,
      surplus: 66,
    });
  });

  it("fim de semana é todo extra e dia sem lançamento não é perdido", () => {
    expect(recoveryOf({ "2026-11-27": 0, "2026-11-28": 100 })).toEqual({
      byDate: { "2026-11-27": 100 },
      lost: 192,
      recovered: 100,
      surplus: 0,
    });
  });
});

describe("feriados", () => {
  const cycle = (month: string, daily: Income["daily"] = {}) =>
    getCycleEarnings({ ...WORK, daily, hours: {} }, month, TODAY);
  const dayOf = (month: string, date: string) => cycle(month).days.find((day) => day.date === date);

  it("feriado não é dia útil: fica fora do plano, do previsto e dos dias a lançar", () => {
    expect(dayOf("2026-12", "2026-12-25")).toMatchObject({ amount: null, holiday: "Natal", planned: 0 });
    expect(cycle("2026-12")).toMatchObject({ forecast: 21 * 192, plan: 21 * 192, openDays: 21 });
  });

  it("o que for lançado no feriado entra como extra", () => {
    expect(cycle("2026-12", { "2026-12-25": 100 }).forecast).toBe(21 * 192 + 100);
    expect(recoveryOf({ "2026-12-25": 100 })).toMatchObject({ lost: 0, surplus: 100 });
  });

  it("inclui a Sexta-feira Santa e ignora feriado no fim de semana", () => {
    expect(dayOf("2027-04", "2027-03-26")?.holiday).toBe("Sexta-feira Santa");
    // 15/11/2026 é domingo.
    expect(dayOf("2026-11", "2026-11-15")?.holiday).toBeNull();
  });
});

describe("contas em horas de trabalho", () => {
  it("divide pelo valor da hora e arredonda o minuto para cima", () => {
    expect(getWorkMinutes(1200, 24)).toBe(3000);
    // R$ 10 a R$ 24/h = 25 min; R$ 10,01 já passa: 26 min.
    expect(getWorkMinutes(10, 24)).toBe(25);
    expect(getWorkMinutes(10.01, 24)).toBe(26);
  });

  it("sem valor da hora não há conta", () => {
    expect(getWorkMinutes(100, 0)).toBeNull();
  });
});

describe("horas do ciclo", () => {
  // O ciclo de dezembro (26/11 a 25/12) tem 21 dias úteis (o Natal é feriado): o plano é 21 × 8h.
  it("soma manhã e tarde dos dias com horas e conta à parte os lançados só em valor", () => {
    const income: Income = {
      ...WORK,
      daily: { "2026-11-26": 192, "2026-11-27": 80, "2026-11-28": 48, "2026-11-30": 100, "2026-12-01": 0 },
      hours: {
        "2026-11-26": { morning: 240, afternoon: 240 },
        "2026-11-27": { morning: 200, afternoon: 0 },
        // Sábado também conta nas lançadas.
        "2026-11-28": { morning: 120, afternoon: 0 },
      },
    };
    const { days } = getCycleEarnings(income, "2026-12", TODAY);
    expect(getCycleHours(days, WORK.hoursPerDay)).toEqual({ logged: 800, planned: 21 * 480, withoutHours: 1 });
  });
});

describe("sobra do mês entre ganho e a lançar", () => {
  const balanceOf = (income: number, earned: number | null, expenses: number): MonthBalance => ({
    month: "2026-12",
    income,
    earned,
    expenses,
    balance: income - expenses,
  });

  it("separa o que o já ganho paga do que depende de lançar", () => {
    // Previsto 4000 − gastos 3000 = 1000 de sobra; só 3200 entraram: 200 já são sobra.
    expect(splitSurplus(balanceOf(4000, 3200, 3000))).toEqual({ secured: 200, pending: 800 });
  });

  it("tudo fica a lançar enquanto o ganho não passa dos gastos ou nada foi lançado", () => {
    expect(splitSurplus(balanceOf(4000, 2500, 3000))).toEqual({ secured: 0, pending: 1000 });
    expect(splitSurplus(balanceOf(4000, null, 3000))).toEqual({ secured: 0, pending: 1000 });
  });

  it("tudo é ganho quando não falta lançar nada, e sem sobra não há o que separar", () => {
    expect(splitSurplus(balanceOf(4000, 4000, 3000))).toEqual({ secured: 1000, pending: 0 });
    expect(splitSurplus(balanceOf(2000, 2000, 3000))).toEqual({ secured: 0, pending: 0 });
  });
});

describe("jornada para recuperar", () => {
  // De 08/12 a 24/12 há 13 dias úteis (25/12 é feriado).
  it("divide o que falta pelos dias úteis que restam, arredondando o minuto para cima", () => {
    // Faltam R$ 96 (4h): 240 min ÷ 13 = 18,5 → 19 min a mais.
    expect(catchUpOf({ "2026-11-26": 96 })).toEqual({ days: 13, minutesPerDay: 499 });
  });

  it("hoje sai da conta depois de lançado", () => {
    expect(catchUpOf({ "2026-11-26": 96, [TODAY]: 192 })).toEqual({ days: 12, minutesPerDay: 500 });
  });

  it("não há o que mostrar sem falta ou sem dia sobrando", () => {
    expect(catchUpOf({ "2026-11-26": 96, "2026-11-27": 288 })).toBeNull();
    expect(catchUpOf({ "2026-11-26": 96 }, "2026-12-26")).toBeNull();
  });
});
