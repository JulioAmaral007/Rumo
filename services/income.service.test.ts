import { describe, expect, it } from "vitest";

import type { Income } from "@/types/income";

import { getCycleEarnings, getRecovery } from "./income.service";

// Ciclo de dezembro: começa na quinta, 26/11. Um dia normal vale R$ 192.
const recoveryOf = (daily: Income["daily"]) =>
  getRecovery(getCycleEarnings({ hourlyRate: 24, hoursPerDay: 8, daily, hours: {} }, "2026-12", "2026-12-08").days);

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
