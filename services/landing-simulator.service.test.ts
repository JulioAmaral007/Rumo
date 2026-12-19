import { describe, expect, it } from "vitest";

import { simulateMonth } from "./landing-simulator.service";

describe("simulateMonth", () => {
  it("conta 22 dias num mês de cinco dias por semana", () => {
    const result = simulateMonth({ hourlyRate: 24, hoursPerDay: 8, daysPerWeek: 5, monthlyBills: 2950 });
    expect(result.workDays).toBe(22);
    expect(result.daily).toBe(192);
    expect(result.income).toBe(4224);
    expect(result.surplus).toBe(1274);
    expect(result.yearly).toBe(15288);
    expect(result.cumulative).toHaveLength(22);
  });

  it("acha o dia trabalhado em que as contas ficam cobertas", () => {
    // 15 dias dão R$ 2.880, 16 dão R$ 3.072.
    expect(simulateMonth({ hourlyRate: 24, hoursPerDay: 8, daysPerWeek: 5, monthlyBills: 2950 }).coverDay).toBe(16);
    expect(simulateMonth({ hourlyRate: 24, hoursPerDay: 8, daysPerWeek: 5, monthlyBills: 192 }).coverDay).toBe(1);
  });

  it("sem contas, já começa coberto", () => {
    expect(simulateMonth({ hourlyRate: 24, hoursPerDay: 8, daysPerWeek: 5, monthlyBills: 0 }).coverDay).toBe(0);
  });

  it("quando falta, não há dia de cobertura nem sobra no ano", () => {
    const result = simulateMonth({ hourlyRate: 10, hoursPerDay: 4, daysPerWeek: 3, monthlyBills: 3000 });
    expect(result.workDays).toBe(13);
    expect(result.surplus).toBe(-2480);
    expect(result.coverDay).toBeNull();
    expect(result.yearly).toBe(0);
  });
});
