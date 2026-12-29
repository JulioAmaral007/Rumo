import { describe, expect, it } from "vitest";

import type { Income } from "@/types/income";

import { EMPTY_PAY_CYCLE } from "@/schemas/pay-cycle.schema";
import { getCatchUp, getCoverage, getCycleEarnings, getCycleHours, getRecovery } from "./income.service";

const TODAY = "2026-12-08";
const WORK = { hourlyRate: 24, hoursPerDay: 8, payCycle: EMPTY_PAY_CYCLE };

/** "Não trabalhei" guarda zero horas; sem elas, o zero seria uma folga planejada. */
const notWorked = (daily: Income["daily"]): Income["hours"] =>
  Object.fromEntries(
    Object.keys(daily)
      .filter((date) => daily[date] === 0)
      .map((date) => [date, { morning: 0, afternoon: 0 }])
  );

// Ciclo de dezembro: começa na quinta, 26/11. Um dia normal vale R$ 192.
const daysOf = (daily: Income["daily"]) =>
  getCycleEarnings({ ...WORK, daily, hours: notWorked(daily) }, "2026-12", TODAY).days;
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

describe("quando o salário cobre as contas", () => {
  const earnings = getCycleEarnings({ ...WORK, daily: { "2026-11-26": 192 }, hours: {} }, "2026-12", TODAY);

  it("conta os dias úteis em aberto que pagam o que falta", () => {
    const coverage = getCoverage(earnings, 600);
    expect(coverage).toMatchObject({ missing: 408, coveredOn: null, loggedDays: 1, daysToCover: 3 });
    expect(coverage.expectedOn).toBe("2026-12-01");
  });

  it("não pede dia nenhum quando o lançado já cobre", () => {
    expect(getCoverage(earnings, 100)).toMatchObject({ missing: 0, coveredOn: "2026-11-26", daysToCover: 0 });
  });

  it("diz que o ciclo não basta quando falta mais do que os dias rendem", () => {
    expect(getCoverage(earnings, 1_000_000)).toMatchObject({ daysToCover: null, expectedOn: null });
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
        "2026-12-01": { morning: 0, afternoon: 0 },
      },
    };
    const { days } = getCycleEarnings(income, "2026-12", TODAY);
    expect(getCycleHours(days, WORK.hoursPerDay)).toEqual({
      logged: 800,
      planned: 21 * 480,
      // Faltaram 4h40 na sexta e 8h na terça; o sábado rendeu 2h. O dia só em valor e os sem lançamento não contam.
      difference: -640,
      withoutHours: 1,
    });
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
