import { describe, expect, it } from "vitest";

import type { Workout } from "@/types/workout";

import { getMeasureTable, getWeightTrend } from "./workout-body.service";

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

describe("getMeasureTable", () => {
  const measures: Measures = {
    "2026-10-16": { arm: 32.5, waist: 82.5 },
    "2026-11-01": { arm: 32.8 },
    "2026-11-16": { arm: 33 },
  };

  it("shows the last two dates before today and the change since the first of them", () => {
    const table = getMeasureTable({ ...measures, "2026-12-16": { arm: 33.5 } }, "2026-12-16");
    expect(table.dates).toEqual(["2026-11-01", "2026-11-16"]);
    expect(table.rows.arm).toEqual({ past: [32.8, 33], today: 33.5, change: 0.7 });
    expect(table.rows.waist).toEqual({ past: [null, null], today: null, change: null });
  });

  it("keeps the tape-measure days in the columns when there is a weighing after them", () => {
    const table = getMeasureTable({ ...measures, "2026-12-09": { weight: 72 } }, "2026-12-16");
    expect(table.dates).toEqual(["2026-11-01", "2026-11-16"]);
  });

  it("compares the past readings while today has none", () => {
    expect(getMeasureTable(measures, "2026-12-16").rows.arm.change).toBe(0.2);
  });
});
