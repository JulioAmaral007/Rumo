import { describe, expect, it } from "vitest";

import { EXERCISE_INDEX } from "@/lib/workout/plan";
import type { ExerciseLog, Workout } from "@/types/workout";

import {
  STALL_SESSIONS,
  estimateOneRepMax,
  getProgressAdvice,
  getProgressSummary,
  getRecentRecords,
  getStrengthSeries,
} from "./workout-strength.service";

describe("estimateOneRepMax", () => {
  it("keeps the load on a single rep", () => {
    expect(estimateOneRepMax(100, 1)).toBe(100);
  });

  it("uses Epley: load × (1 + reps ÷ 30)", () => {
    expect(estimateOneRepMax(60, 10)).toBeCloseTo(80);
  });
});

describe("getStrengthSeries", () => {
  it("returns the estimated 1RM of each day, oldest first, so more reps at the same load count", () => {
    const log: ExerciseLog = {
      "2026-12-03": { kg: 62.5, reps: 8 },
      "2026-12-01": { kg: 60, reps: 10 },
    };
    expect(getStrengthSeries(log)).toEqual([
      { date: "2026-12-01", value: 80, reps: null },
      { date: "2026-12-03", value: 79.2, reps: null },
    ]);
  });

  it("falls back to the plain load when no day has repetitions", () => {
    expect(getStrengthSeries({ "2026-12-01": { kg: 50, reps: null } })).toEqual([
      { date: "2026-12-01", value: 50, reps: null },
    ]);
  });

  it("is empty without a load", () => {
    expect(getStrengthSeries({ "2026-12-01": { kg: null, reps: 12 } })).toEqual([]);
  });
});

describe("getProgressAdvice", () => {
  const today = "2026-12-08";

  it("says to raise the load when the top of the range was hit (upper body: 2.5–5%)", () => {
    const log: ExerciseLog = { [today]: { kg: 40, reps: 12 } };
    expect(getProgressAdvice(log, 12, false, today)).toEqual({
      kind: "raise",
      kg: 40,
      reps: 12,
      from: 41,
      to: 42,
      isToday: true,
    });
  });

  it("asks for a bigger raise on the lower body (5–10%) and marks an older session as not today", () => {
    const log: ExerciseLog = { "2026-12-04": { kg: 100, reps: 12 } };
    expect(getProgressAdvice(log, 12, true, today)).toMatchObject({ kind: "raise", from: 105, to: 110, isToday: false });
  });

  it("says to hold the load and chase one more rep below the top of the range", () => {
    const log: ExerciseLog = { "2026-12-04": { kg: 40, reps: 9 } };
    expect(getProgressAdvice(log, 12, false, today)).toEqual({
      kind: "hold",
      kg: 40,
      reps: 9,
      target: 10,
      isToday: false,
    });
  });

  it("flags a stall after three sessions in a row without passing the best one", () => {
    const log: ExerciseLog = {
      "2026-11-20": { kg: 40, reps: 10 },
      "2026-11-24": { kg: 40, reps: 9 },
      "2026-11-28": { kg: 40, reps: 9 },
      "2026-12-04": { kg: 40, reps: 9 },
    };
    expect(getProgressAdvice(log, 12, false, today)).toEqual({
      kind: "stalled",
      sessions: STALL_SESSIONS,
      isToday: false,
    });
  });

  it("does not call it a stall while a session still beats the best before it", () => {
    const log: ExerciseLog = {
      "2026-11-20": { kg: 40, reps: 8 },
      "2026-11-24": { kg: 40, reps: 9 },
      "2026-11-28": { kg: 40, reps: 9 },
    };
    expect(getProgressAdvice(log, 12, false, today)?.kind).toBe("hold");
  });

  it("only looks at sessions up to the day on screen", () => {
    const log: ExerciseLog = {
      "2026-12-01": { kg: 40, reps: 9 },
      "2026-12-08": { kg: 40, reps: 12 },
    };
    expect(getProgressAdvice(log, 12, false, "2026-12-04")).toMatchObject({ kind: "hold", reps: 9 });
  });

  it("has no advice without a session with load and repetitions, or without a range", () => {
    expect(getProgressAdvice({}, 12, false, today)).toBeNull();
    expect(getProgressAdvice({ [today]: { kg: 40, reps: null } }, 12, false, today)).toBeNull();
    expect(getProgressAdvice({ [today]: { kg: 40, reps: 10 } }, 0, false, today)).toBeNull();
  });
});

describe("getProgressSummary", () => {
  it("lists, in plan order, who can raise the load and who is stalled", () => {
    const logs: Workout["logs"] = {
      // Cadeira extensora (10–15): bateu 15, pode subir.
      "pe-extensora": { "2026-12-04": { kg: 40, reps: 15 } },
      // Mesa flexora (8–12): três treinos sem passar do primeiro.
      "pe-flexora": {
        "2026-11-20": { kg: 50, reps: 10 },
        "2026-11-27": { kg: 45, reps: 10 },
        "2026-12-01": { kg: 45, reps: 10 },
        "2026-12-04": { kg: 45, reps: 10 },
      },
      // Fora do plano: ignorado.
      "xx-antigo": { "2026-12-04": { kg: 10, reps: 50 } },
    };
    expect(getProgressSummary(logs, "2026-12-08")).toEqual({
      raise: [EXERCISE_INDEX.get("pe-extensora")?.name],
      stalled: [EXERCISE_INDEX.get("pe-flexora")?.name],
    });
  });
});

describe("getRecentRecords", () => {
  const today = "2026-12-08";
  const logs = (log: ExerciseLog): Workout["logs"] => ({ "pe-extensora": log });

  it("returns the latest session that passed the best of everything before it, with the gain", () => {
    const records = getRecentRecords(
      logs({
        "2026-11-01": { kg: 50, reps: 10 },
        "2026-12-01": { kg: 55, reps: 10 },
        "2026-12-05": { kg: 55, reps: 10 },
      }),
      today,
      28
    );
    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({ id: "pe-extensora", date: "2026-12-01", kg: 55, reps: 10 });
    expect(records[0].gain).toBeCloseTo(6.6);
  });

  it("leaves out a record older than the window", () => {
    const old = logs({ "2026-11-01": { kg: 50, reps: 10 }, "2026-12-01": { kg: 55, reps: 10 } });
    expect(getRecentRecords(old, today, 3)).toEqual([]);
  });

  it("does not count the first session of an exercise as a record", () => {
    expect(getRecentRecords(logs({ "2026-12-05": { kg: 55, reps: 10 } }), today, 28)).toEqual([]);
  });

  it("ignores exercises that are not in the plan and lists the newest first", () => {
    const records = getRecentRecords(
      {
        "pe-extensora": { "2026-11-20": { kg: 50, reps: 10 }, "2026-12-02": { kg: 55, reps: 10 } },
        "pl-roscaw": { "2026-11-20": { kg: 20, reps: 10 }, "2026-12-06": { kg: 22, reps: 10 } },
        "xx-inexistente": { "2026-11-20": { kg: 1, reps: 1 }, "2026-12-06": { kg: 99, reps: 99 } },
      },
      today,
      28
    );
    expect(records.map((record) => record.id)).toEqual(["pl-roscaw", "pe-extensora"]);
  });
});
