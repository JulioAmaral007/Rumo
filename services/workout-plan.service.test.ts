import { describe, expect, it } from "vitest";

import {
  DEFAULT_PLAN,
  addExercise,
  changeSets,
  findDaySession,
  getOpeningSession,
  getSheet,
  removeExercise,
} from "./workout-plan.service";

describe("getOpeningSession", () => {
  it("opens the sheet of the day, and on a rest day the next one", () => {
    // 2026-12-23 é quarta; 2026-12-26 é sábado.
    expect(getOpeningSession(DEFAULT_PLAN, "2026-12-23")).toBe("pu");
    expect(getOpeningSession(DEFAULT_PLAN, "2026-12-26")).toBe("cp");
  });
});

describe("editing a sheet", () => {
  it("keeps the number of sets between 1 and 8", () => {
    const sets = (delta: number) => getSheet(changeSets(DEFAULT_PLAN, "pu", "pu-supinoinc", delta), "pu")[0].sets;
    expect(sets(1)).toBe(5);
    expect(sets(-10)).toBe(1);
    expect(sets(10)).toBe(8);
  });

  it("brings an app exercise back under its own id, so the history returns with it", () => {
    const without = removeExercise(DEFAULT_PLAN, "pu", "pu-supinoinc");
    const result = addExercise(without, "pu", "supino inclinado com HALTERES", "pu-x1");
    if (!("plan" in result)) throw new Error(result.error);
    expect(getSheet(result.plan, "pu").at(-1)).toMatchObject({ id: "pu-supinoinc", sets: 4 });
    expect(result.plan.custom).toEqual({});
  });

  it("creates a new exercise by name and refuses a repeated or empty one", () => {
    const result = addExercise(DEFAULT_PLAN, "pu", " Flexão no chão ", "pu-x1");
    if (!("plan" in result)) throw new Error(result.error);
    expect(getSheet(result.plan, "pu").at(-1)).toMatchObject({ id: "pu-x1", name: "Flexão no chão", sets: 3, reps: "8–12" });
    expect(addExercise(result.plan, "pu", "flexao no chao", "pu-x2")).toHaveProperty("error");
    expect(addExercise(DEFAULT_PLAN, "pu", "  ", "pu-x2")).toHaveProperty("error");
  });

  it("finds the sheet of a day by what was done in it", () => {
    expect(findDaySession(DEFAULT_PLAN, ["pe-extensora", "pe-flexora", "pu-elevlat"])).toBe("pe");
    expect(findDaySession(DEFAULT_PLAN, ["xx"])).toBeNull();
  });
});
