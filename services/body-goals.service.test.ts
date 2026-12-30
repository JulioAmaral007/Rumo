import { describe, expect, it } from "vitest";

import { getBodyGoals, getGoalGap } from "./body-goals.service";

describe("getBodyGoals", () => {
  it("derives the goals from the height and the wrist", () => {
    expect(getBodyGoals(178, 16.5)).toEqual({ weight: 79, waist: 80, shoulders: 121, chest: 107, hips: 91, thigh: 57, arm: 39, calf: 36 });
  });

  it("keeps the waist under half the height and the weight in the healthy BMI band", () => {
    for (const height of [160, 170, 178, 190]) {
      const goals = getBodyGoals(height, 17);
      expect(goals.waist).toBeLessThan(height / 2);
      expect(goals.weight / (height / 100) ** 2).toBeLessThan(25.2);
    }
  });
});

describe("getGoalGap", () => {
  it("asks for growth only until the goal", () => {
    expect(getGoalGap("arm", 41, 34.9)).toBe(6.1);
    expect(getGoalGap("arm", 41, 42)).toBe(0);
  });

  it("asks the waist only to come down", () => {
    expect(getGoalGap("waist", 80, 81.6)).toBe(-1.6);
    expect(getGoalGap("waist", 80, 76)).toBe(0);
  });

  it("goes both ways for the weight, with some slack", () => {
    expect(getGoalGap("weight", 79, 75)).toBe(4);
    expect(getGoalGap("weight", 79, 85)).toBe(-6);
    expect(getGoalGap("weight", 79, 78.2)).toBe(0);
  });
});
