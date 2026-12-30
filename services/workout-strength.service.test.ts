import { describe, expect, it } from "vitest";

import type { ExerciseLog, WorkoutSet } from "@/types/workout";

import {
  STALL_SESSIONS,
  describeWarmup,
  estimateOneRepMax,
  getGoalShare,
  getLoadPoints,
  getProgressAdvice,
  getRepsToRaise,
} from "./workout-strength.service";

const TODAY = "2026-12-08";
const TARGET = { reps: "8–12", sets: 3, step: 2.5 };

function log(entries: Record<string, [number | null, number | null][]>): ExerciseLog {
  return Object.fromEntries(
    Object.entries(entries).map(([date, sets]) => [
      date,
      { sets: sets.map<WorkoutSet>(([kg, reps]) => ({ kg, reps })), note: null },
    ])
  );
}

describe("estimateOneRepMax", () => {
  it("keeps the load on a single rep and uses Epley above it", () => {
    expect(estimateOneRepMax(100, 1)).toBe(100);
    expect(estimateOneRepMax(60, 10)).toBeCloseTo(80);
  });
});

describe("getLoadPoints", () => {
  it("gives the heaviest load and the reps of each day, oldest first, up to the date", () => {
    const history = log({ "2026-12-03": [[40, 10], [42.5, 8]], "2026-12-01": [[40, 12]], "2026-12-20": [[50, 5]] });
    expect(getLoadPoints(history, TODAY)).toEqual([
      { date: "2026-12-01", kg: 40, reps: [12] },
      { date: "2026-12-03", kg: 42.5, reps: [10, 8] },
    ]);
  });

  it("leaves out a day with only a note", () => {
    expect(getLoadPoints({ "2026-12-01": { sets: [], note: "dor" } }, TODAY)).toEqual([]);
  });
});

describe("getGoalShare", () => {
  it("is full only when every set reached the top of the range", () => {
    expect(getGoalShare([12, 12, 12], TARGET)).toBe(1);
    expect(getGoalShare([15, 12, 9], TARGET)).toBeCloseTo(33 / 36);
    expect(getGoalShare([12, 12], TARGET)).toBeCloseTo(24 / 36);
    expect(getGoalShare([], TARGET)).toBe(0);
  });

  it("takes a single set as the working set, except on the day still open", () => {
    expect(getGoalShare([12], TARGET)).toBe(1);
    expect(getGoalShare([12], TARGET, true)).toBeCloseTo(12 / 36);
  });
});

describe("getProgressAdvice", () => {
  it("raises one step when every set reached the top of the range", () => {
    const history = log({ "2026-12-04": [[40, 12], [40, 12], [40, 12]] });
    expect(getProgressAdvice(history, TARGET, TODAY)).toMatchObject({ kind: "raise", kg: 42.5 });
  });

  it("holds the load while a set is missing or below the top", () => {
    expect(getProgressAdvice(log({ "2026-12-04": [[40, 12], [40, 12]] }), TARGET, TODAY)?.kind).toBe("hold");
    expect(getProgressAdvice(log({ "2026-12-04": [[40, 12], [40, 12], [40, 11]] }), TARGET, TODAY)?.kind).toBe("hold");
  });

  it("takes an old record, of a single set, as the working set", () => {
    expect(getProgressAdvice(log({ "2026-12-04": [[40, 12]] }), TARGET, TODAY)?.kind).toBe("raise");
  });

  it("does not count what was logged on the day itself", () => {
    const history = log({ [TODAY]: [[40, 12], [40, 12], [40, 12]] });
    expect(getProgressAdvice(history, TARGET, TODAY)).toBeNull();
  });

  it("flags a stall after three sessions in a row without passing the best one", () => {
    const history = log({
      "2026-11-20": [[40, 10]],
      "2026-11-24": [[40, 9]],
      "2026-11-28": [[40, 9]],
      "2026-12-04": [[40, 9]],
    });
    expect(getProgressAdvice(history, TARGET, TODAY)).toMatchObject({ kind: "stalled", sessions: STALL_SESSIONS });
  });
});

describe("getRepsToRaise", () => {
  it("counts the reps missing for every set to reach the top", () => {
    expect(getRepsToRaise([12, 10], TARGET)).toBe(14);
    expect(getRepsToRaise([12, 12, 12], TARGET)).toBe(0);
  });
});

describe("describeWarmup", () => {
  it("rounds the warm-up loads to the step of the exercise", () => {
    expect(describeWarmup({ warmup: "ramp", step: 2.5 }, 30)).toBe("Aqueça com 15 kg × 8 e 25 kg × 4.");
    expect(describeWarmup({ warmup: "single", step: 5 }, 42)).toBe("Aqueça com 35 kg × 4.");
    expect(describeWarmup({ warmup: "none", step: 5 }, 42)).toBe("Sem série de aquecimento neste.");
  });
});
