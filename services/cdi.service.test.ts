import { describe, expect, it } from "vitest";

import type { CdiDay } from "@/types/cdi";

import { getCdiFactor, getOfficialCdi, getRateUpdate, toAnnualRate } from "./cdi.service";

/** 13,90% ao ano até quarta, 13,65% de quinta em diante (16 a 18/09/2026). */
const HIGH = 0.05166;
const LOW = 0.050788;
const days: CdiDay[] = [
  { date: "2026-09-15", rate: HIGH },
  { date: "2026-09-16", rate: HIGH },
  { date: "2026-09-17", rate: LOW },
  { date: "2026-09-18", rate: LOW },
];
const grow = (...rates: number[]) => rates.reduce((factor, rate) => factor * (1 + rate / 100), 1);

describe("toAnnualRate", () => {
  it("chega à taxa anunciada ao ano", () => {
    expect(toAnnualRate(LOW)).toBe(13.65);
    expect(toAnnualRate(HIGH)).toBe(13.9);
  });
});

describe("getOfficialCdi", () => {
  it("é a do último dia publicado", () => {
    expect(getOfficialCdi(days)).toEqual({ annualRate: 13.65, date: "2026-09-18" });
    expect(getOfficialCdi([])).toBeNull();
  });
});

describe("getRateUpdate", () => {
  it("troca uma taxa que o Banco Central já publicou e mudou", () => {
    expect(getRateUpdate(13.9, days)).toBe(13.65);
  });

  it("não mexe na taxa em dia, na digitada pela pessoa, nem sem resposta", () => {
    expect(getRateUpdate(13.65, days)).toBeNull();
    expect(getRateUpdate(13, days)).toBeNull();
    expect(getRateUpdate(13.9, [])).toBeNull();
  });
});

describe("getCdiFactor", () => {
  it("acumula a taxa de cada dia, do dia da compra até a véspera de hoje", () => {
    expect(getCdiFactor(days, 13.65, "2026-09-16", "2026-09-18")).toBeCloseTo(grow(HIGH, LOW), 12);
  });

  it("não rende no próprio dia nem no fim de semana", () => {
    expect(getCdiFactor(days, 13.65, "2026-09-18", "2026-09-18")).toBe(1);
    expect(getCdiFactor(days, 13.65, "2026-09-19", "2026-09-21")).toBe(1);
  });

  it("repete a última taxa nos dias úteis ainda não publicados", () => {
    // Sexta (publicada), segunda e terça.
    expect(getCdiFactor(days, 13.65, "2026-09-18", "2026-09-23")).toBeCloseTo(grow(LOW, LOW, LOW), 12);
    // Comprado depois do último dia publicado: só terça.
    expect(getCdiFactor(days, 13.65, "2026-09-22", "2026-09-23")).toBeCloseTo(grow(LOW), 12);
  });

  it("usa a taxa salva antes do histórico e quando não há histórico", () => {
    expect(getCdiFactor([], 10, "2025-09-18", "2026-09-18")).toBeCloseTo(1.1, 12);
    expect(getCdiFactor(days, 10, "2025-09-15", "2026-09-16")).toBeCloseTo(1.1 * grow(HIGH), 12);
  });
});
