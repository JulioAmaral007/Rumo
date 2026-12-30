import { describe, expect, it } from "vitest";

import { getBodyWidths } from "./body-shape.service";

describe("getBodyWidths", () => {
  it("follows each measure", () => {
    const before = getBodyWidths([{ waist: 90, arm: 33 }]);
    const after = getBodyWidths([{ waist: 80, arm: 36 }]);
    expect(after.waist).toBeLessThan(before.waist);
    expect(after.arm).toBeGreaterThan(before.arm);
    expect(after.chest).toBe(before.chest);
  });

  it("uses the newest plausible value, ignoring a half-typed one", () => {
    expect(getBodyWidths([{ arm: 3 }, { arm: 36 }])).toEqual(getBodyWidths([{ arm: 36 }]));
    expect(getBodyWidths([{}, { arm: 36 }])).toEqual(getBodyWidths([{ arm: 36 }]));
  });

  it("draws an average body before the first measure", () => {
    const widths = getBodyWidths([]);
    expect(widths.shoulders).toBeGreaterThan(widths.chest);
    expect(widths.chest).toBeGreaterThan(widths.waist);
  });
});
