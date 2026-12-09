import { describe, expect, it } from "vitest";

import type { Workout } from "@/types/workout";

import { getMeasureChange, getWeightTrend } from "./workout-body.service";

type Measures = Workout["measures"];

function weights(entries: Record<string, number>): Measures {
  return Object.fromEntries(Object.entries(entries).map(([date, weight]) => [date, { weight }]));
}

describe("getWeightTrend", () => {
  it("is null without a weight", () => {
    expect(getWeightTrend({})).toBeNull();
    expect(getWeightTrend({ "2026-12-01": { waist: 80 } })).toBeNull();
  });

  it("with one weighing gives the weight but no pace", () => {
    const trend = getWeightTrend(weights({ "2026-12-08": 71.2 }));
    expect(trend).toMatchObject({ average: 71.2, asOf: "2026-12-08", perWeek: null, status: null });
  });

  it("averages the readings of the last 7 days, so one weighing does not decide", () => {
    const trend = getWeightTrend(weights({ "2026-12-04": 70, "2026-12-08": 71, "2026-11-20": 60 }));
    expect(trend?.average).toBe(70.5);
  });

  it("measures the pace in kg per week and says it is inside the lean gain band (0.25–0.5% a week)", () => {
    const trend = getWeightTrend(
      weights({ "2026-11-10": 70, "2026-11-17": 70.3, "2026-11-24": 70.6, "2026-12-01": 70.9, "2026-12-08": 71.2 })
    );
    expect(trend?.perWeek).toBeCloseTo(0.3);
    expect(trend?.band).toEqual({ min: 0.18, max: 0.36 });
    expect(trend?.status).toBe("in");
  });

  it("says below the band when the weight is flat and above it when it climbs too fast", () => {
    const flat = getWeightTrend(weights({ "2026-11-17": 70, "2026-11-24": 70, "2026-12-01": 70, "2026-12-08": 70 }));
    expect(flat?.status).toBe("low");

    const fast = getWeightTrend(weights({ "2026-11-17": 70, "2026-11-24": 71, "2026-12-01": 72, "2026-12-08": 73 }));
    expect(fast?.status).toBe("high");
  });

  it("gives no pace with readings too close together or too few", () => {
    expect(getWeightTrend(weights({ "2026-12-05": 70, "2026-12-06": 70.2, "2026-12-08": 70.4 }))?.perWeek).toBeNull();
    expect(getWeightTrend(weights({ "2026-11-20": 70, "2026-12-08": 71 }))?.perWeek).toBeNull();
  });
});

describe("getMeasureChange", () => {
  const waist: Measures = {
    "2026-11-01": { waist: 85 },
    "2026-11-20": { waist: 84 },
    "2026-12-08": { waist: 83.5 },
  };

  it("compares with the oldest reading inside the window", () => {
    expect(getMeasureChange(waist, "waist", 28)).toEqual({
      last: { date: "2026-12-08", value: 83.5, reps: null },
      change: -0.5,
      since: "2026-11-20",
    });
  });

  it("has no change with a single reading, and nothing without any", () => {
    expect(getMeasureChange({ "2026-12-08": { arm: 38 } }, "arm", 28)).toMatchObject({ change: null, since: null });
    expect(getMeasureChange({}, "arm", 28)).toBeNull();
  });
});
