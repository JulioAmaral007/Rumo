import { describe, expect, it } from "vitest";

import { getWeeklyMuscleSets } from "./workout-volume.service";
import { DEFAULT_PLAN, setDaySession } from "./workout-plan.service";

function setsOf(plan: typeof DEFAULT_PLAN, muscle: string): number {
  const found = getWeeklyMuscleSets(plan).find((item) => item.muscle === muscle);
  if (!found) throw new Error(`músculo sem volume: ${muscle}`);
  return found.sets;
}

describe("getWeeklyMuscleSets", () => {
  it("counts a sheet once per day it falls on", () => {
    // Perna cai terça e sexta: extensora 3 + leg press 4, duas vezes.
    expect(setsOf(DEFAULT_PLAN, "quads")).toBe(14);
    expect(setsOf(DEFAULT_PLAN, "chest")).toBe(13);
    // Sem a sexta, metade.
    expect(setsOf(setDaySession(DEFAULT_PLAN, 4, null), "quads")).toBe(7);
  });

  it("lists the muscles from the most to the least trained", () => {
    const sets = getWeeklyMuscleSets(DEFAULT_PLAN).map((item) => item.sets);
    expect(sets).toEqual([...sets].sort((a, b) => b - a));
  });
});
