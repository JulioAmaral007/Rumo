import { describe, expect, it } from "vitest";

import { cycleDatesInputSchema, EMPTY_PAY_CYCLE } from "@/schemas/pay-cycle.schema";

import { getPayCycle, getPayMonth, withClosingDay, withCycleDates, withoutCycleEnd } from "./pay-cycle.service";

const dates = (month: string, rules = EMPTY_PAY_CYCLE) => {
  const { start, end } = getPayCycle(month, rules);
  return [start, end];
};

describe("ciclo do salário", () => {
  it("sem nada configurado, vai do dia 26 ao 25", () => {
    expect(dates("2027-01")).toEqual(["2026-12-26", "2027-01-25"]);
    expect(getPayMonth("2026-12-31", EMPTY_PAY_CYCLE)).toBe("2027-01");
  });

  it("um novo dia de fechamento vale do mês escolhido em diante", () => {
    const rules = withClosingDay(EMPTY_PAY_CYCLE, { fromMonth: "2027-01", day: 20 });
    expect(dates("2026-12", rules)).toEqual(["2026-11-26", "2026-12-25"]);
    expect(dates("2027-01", rules)).toEqual(["2026-12-26", "2027-01-20"]);
    expect(dates("2027-02", rules)).toEqual(["2027-01-21", "2027-02-20"]);
  });

  it("o dia 31 fecha no último dia de cada mês", () => {
    const rules = withClosingDay(EMPTY_PAY_CYCLE, { fromMonth: "2027-02", day: 31 });
    expect(dates("2027-02", rules)).toEqual(["2027-01-26", "2027-02-28"]);
    expect(dates("2027-03", rules)).toEqual(["2027-03-01", "2027-03-31"]);
  });

  it("mudar as datas de um ciclo ajusta os vizinhos, sem sobrar nem faltar dia", () => {
    const rules = withCycleDates(EMPTY_PAY_CYCLE, { month: "2026-12", start: "2026-11-21", end: "2026-12-23" });
    expect(dates("2026-11", rules)).toEqual(["2026-10-26", "2026-11-20"]);
    expect(dates("2026-12", rules)).toEqual(["2026-11-21", "2026-12-23"]);
    expect(dates("2027-01", rules)).toEqual(["2026-12-24", "2027-01-25"]);
    expect([getPayMonth("2026-12-23", rules), getPayMonth("2026-12-24", rules)]).toEqual(["2026-12", "2027-01"]);
  });

  it("voltar ao padrão tira a data própria; a data igual à da regra nem é guardada", () => {
    const rules = withCycleDates(EMPTY_PAY_CYCLE, { month: "2026-12", start: "2026-11-26", end: "2026-12-23" });
    expect(rules.ends).toEqual({ "2026-12": "2026-12-23" });
    expect(withoutCycleEnd(rules, "2026-12")).toEqual(EMPTY_PAY_CYCLE);
  });

  it("recusa fim fora do mês e início longe demais", () => {
    const parse = (start: string, end: string) => cycleDatesInputSchema.safeParse({ month: "2026-12", start, end }).success;
    expect(parse("2026-11-26", "2027-01-02")).toBe(false);
    expect(parse("2026-11-01", "2026-12-25")).toBe(false);
    expect(parse("2026-12-02", "2026-12-25")).toBe(false);
    expect(parse("2026-12-01", "2026-12-31")).toBe(true);
  });
});
