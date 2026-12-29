import { describe, expect, it } from "vitest";

import { EMPTY_INCOME } from "@/schemas/income.schema";
import type { Expense } from "@/types/expense";
import type { Income } from "@/types/income";

import { getYearSummary } from "./year.service";

/** Horas por dia, a R$ 24 a hora; `null` = folga planejada. */
function incomeOf(entries: Record<string, number | null>): Income {
  const income: Income = { ...EMPTY_INCOME, hourlyRate: 24, hoursPerDay: 8, daily: {}, hours: {} };
  for (const [date, hours] of Object.entries(entries)) {
    income.daily[date] = (hours ?? 0) * 24;
    if (hours !== null) income.hours[date] = { morning: hours * 60, afternoon: 0 };
  }
  return income;
}

describe("o ano", () => {
  const rent: Expense = {
    id: "rent",
    kind: "fixed",
    name: "Aluguel",
    startMonth: "2026-10",
    endMonth: null,
    paidMonths: [],
    createdAt: "2026-10-01T00:00:00.000Z",
    updatedAt: "2026-10-01T00:00:00.000Z",
    deletedAt: null,
    amounts: { "2026-10": 100 },
    overrides: {},
  };
  // Novembro e dezembro fecham em 2026; janeiro é de outro ano.
  const income = incomeOf({ "2026-11-10": 8, "2026-11-26": 8, "2026-12-28": 8 });

  it("com dezembro em andamento, só há ganho: a sobra não olha para trás dele", () => {
    const summary = getYearSummary(income, [rent], "2026-03", "2026-12-10");
    expect(summary).toMatchObject({ year: 2026, earned: 384, loggedMonths: 2, leftMonths: 0, expenses: 0, left: null });
    expect(summary.months).toHaveLength(12);
    expect(summary.months[10]).toMatchObject({ month: "2026-11", hasEntries: true, isOpen: false, left: null });
    expect(summary.months[11]).toEqual({ month: "2026-12", earned: 192, hasEntries: true, isOpen: true, left: null });
  });

  it("dezembro fechado começa a contagem da sobra, sem as contas dos meses antes dele", () => {
    const summary = getYearSummary(income, [rent], "2026-12", "2026-12-26");
    expect(summary).toMatchObject({ earned: 384, leftMonths: 1, expenses: 100, left: 92 });
    expect(summary.months[11].left).toBe(92);
  });

  it("nos anos seguintes contam todos os meses fechados com lançamento", () => {
    const next = incomeOf({ "2026-12-28": 8, "2027-02-01": 2, "2027-04-01": 8 });
    // Janeiro (+92) e fevereiro (−52); março não tem lançamento, e abril está em andamento.
    expect(getYearSummary(next, [rent], "2027-04", "2027-04-10")).toMatchObject({ earned: 432, leftMonths: 2, expenses: 200, left: 40 });
  });

  it("um mês só com folga planejada não tem lançamento", () => {
    expect(getYearSummary(incomeOf({ "2026-12-30": null }), [rent], "2027-01", "2026-12-29")).toMatchObject({ loggedMonths: 0, left: null });
  });
});
