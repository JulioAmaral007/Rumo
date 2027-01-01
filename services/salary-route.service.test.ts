import { describe, expect, it } from "vitest";

import { EMPTY_PAY_CYCLE } from "@/schemas/pay-cycle.schema";
import type { Expense, Occurrence } from "@/types/expense";
import type { Income } from "@/types/income";

import { getCycleEarnings } from "./income.service";
import { getPaceOptions, getSalaryRoute } from "./salary-route.service";

const TODAY = "2026-12-08";
const MONTH = "2026-12";

function bill(id: string, amount: number, kind: "fixed" | "single" = "fixed"): Occurrence {
  const base = {
    id,
    name: id,
    startMonth: MONTH,
    endMonth: null,
    paidMonths: [],
    createdAt: "",
    updatedAt: "",
    deletedAt: null,
  };
  const expense: Expense =
    kind === "fixed" ? { ...base, kind, amounts: { [MONTH]: amount }, overrides: {} } : { ...base, kind, amount };
  return { expense, month: MONTH, amount, paid: false, installmentNumber: null };
}

// Ciclo de 26/11 a 25/12, com 21 dias úteis (o Natal é feriado). Um dia normal vale R$ 192.
function routeOf(daily: Income["daily"], fixed: Occurrence[], hoursPerDay = 8, today = TODAY) {
  const income: Income = { hourlyRate: 24, hoursPerDay: 8, payCycle: EMPTY_PAY_CYCLE, daily, hours: {} };
  const earnings = getCycleEarnings(income, MONTH, today);
  const total = fixed.reduce((sum, { amount }) => sum + amount, 0);
  const summary = { fixed, installments: [], singles: [], total };
  return {
    earnings,
    route: getSalaryRoute({ earnings, summary, hourlyRate: 24, hoursPerDay, maxHoursPerDay: 10, today }),
  };
}

describe("o caminho do salário", () => {
  it("põe as contas em fila, da mais barata para a mais cara, e acha a próxima", () => {
    const { route } = routeOf({ "2026-11-26": 192, "2026-11-27": 192 }, [bill("luz", 100), bill("casa", 300)]);
    expect(route.stops.map(({ id, position, isCovered }) => ({ id, position, isCovered }))).toEqual([
      { id: "luz", position: 100, isCovered: true },
      { id: "casa", position: 400, isCovered: false },
    ]);
    expect(route.nextStop).toMatchObject({ id: "casa", missing: 16, minutes: 40 });
  });

  it("na jornada combinada, diz o mesmo que o previsto", () => {
    const { earnings, route } = routeOf({ "2026-11-26": 192 }, [bill("casa", 600)]);
    expect(route.arrival).toBe(earnings.forecast);
    expect(route.coveredOn).toBe("2026-12-01");
    expect(route.daysToCover).toBe(3);
  });

  it("o ritmo muda só os dias de hoje em diante e não muda a escala", () => {
    const normal = routeOf({}, [bill("casa", 600)]).route;
    const faster = routeOf({}, [bill("casa", 600)], 9).route;
    expect(faster.arrival - normal.arrival).toBe(24 * normal.daysAhead);
    // Os oito dias úteis de 26/11 a 07/12 já passaram.
    expect(normal.daysAhead).toBe(13);
    expect(faster.length).toBe(normal.length);
  });

  it("sem alcançar as contas, não há dia e a rota vai até elas", () => {
    const { route } = routeOf({}, [bill("casa", 9000)]);
    expect(route).toMatchObject({ coveredOn: null, daysToCover: null });
    expect(route.leftover).toBeLessThan(0);
    expect(route.length).toBeGreaterThan(9000);
  });

  it("num mês passado sem lançamento, não inventa salário", () => {
    const { route } = routeOf({}, [bill("casa", 600)], 8, "2027-02-10");
    expect(route).toMatchObject({ earned: 0, arrival: 0, dayMarks: [], daysAhead: 0 });
  });
});

describe("as jornadas para experimentar", () => {
  it("uma hora a menos e até duas a mais, sem sair do dia", () => {
    expect(getPaceOptions(8)).toEqual([7, 8, 9, 10]);
    expect(getPaceOptions(1)).toEqual([1, 2, 3]);
  });
});
