import { describe, expect, it } from "vitest";

import type { AllocationCheck } from "@/types/asset";
import type { ReserveCheck } from "@/types/overview";

import { getContributionPlan } from "./contribution-plan.service";

const check = (overrides: Partial<AllocationCheck>): AllocationCheck => ({
  id: "stock",
  label: "Ações",
  kind: "max",
  limit: 0.3,
  share: 0.1,
  isOk: true,
  offenders: [],
  excluded: [],
  fix: null,
  ...overrides,
});

const reserve = (overrides: Partial<ReserveCheck> = {}): ReserveCheck => ({
  floorMonths: 6,
  months: 1.3,
  isOk: false,
  missing: 13000,
  monthly: 2500,
  withInstallments: false,
  ...overrides,
});

describe("getContributionPlan", () => {
  const crypto = check({ id: "crypto", label: "Criptoativos", isOk: false, fix: { contribute: 1000, reserveBreaksFloor: false } });
  const international = check({
    id: "international",
    label: "Internacionais",
    kind: "min",
    isOk: false,
    fix: { contribute: 100, reserveBreaksFloor: false },
  });
  const visc = check({
    id: "single-fii",
    label: "Cada FII",
    isOk: false,
    offenders: [{ ticker: "VISC11", share: 0.054 }],
    fix: { contribute: 400, reserveBreaksFloor: false },
  });

  it("pede o maior dos aportes, que resolve os outros por diluição", () => {
    const plan = getContributionPlan([international, visc, crypto], null, null);
    expect(plan?.amount).toBe(1000);
    expect(plan?.driver).toBe("Criptoativos");
    expect(plan?.fixes.map((fix) => fix.name)).toEqual(["Internacionais", "VISC11", "Criptoativos"]);
  });

  it("manda para internacionais quando o piso deles está fora", () => {
    expect(getContributionPlan([international, crypto], null, null)?.destination).toBe("international");
    expect(getContributionPlan([crypto], null, null)?.destination).toBe("free");
  });

  it("manda para internacionais quando a reserva estouraria o piso", () => {
    const squeezed = check({ ...crypto, fix: { contribute: 1000, reserveBreaksFloor: true } });
    expect(getContributionPlan([squeezed], null, null)?.destination).toBe("international");
  });

  it("conta a reserva como alerta à parte", () => {
    const plan = getContributionPlan([crypto], reserve(), null);
    expect(plan?.alerts).toBe(2);
    expect(plan?.reserve).toEqual({ missing: 13000, floorMonths: 6 });
    expect(getContributionPlan([crypto], reserve({ isOk: true }), null)?.reserve).toBeNull();
  });

  it("devolve null sem limite de fatia fora", () => {
    expect(getContributionPlan([check({})], reserve(), null)).toBeNull();
  });
});
