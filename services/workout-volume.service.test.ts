import { describe, expect, it } from "vitest";

import { EMPTY_WORKOUT } from "@/schemas/workout.schema";
import type { Workout } from "@/types/workout";

import { getConsistency, getWeeklyMuscleVolume } from "./workout-volume.service";

const WEEK = ["2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11", "2026-12-12", "2026-12-13"];

function volumeOf(workout: Workout, muscle: string) {
  const found = getWeeklyMuscleVolume(workout, WEEK).find((item) => item.muscle === muscle);
  if (!found) throw new Error(`músculo sem volume: ${muscle}`);
  return found;
}

describe("getWeeklyMuscleVolume", () => {
  it("plans the week from the exercises: a session counts once per day it falls on", () => {
    // Perna cai terça e sexta: extensora 3 + leg press 4, duas vezes.
    expect(volumeOf(EMPTY_WORKOUT, "quads").planned).toBe(14);
    // Supino inclinado 4 + crucifixo 3 (quarta) e supino máquina 3 + crossover 3 (segunda): o peito tem dois dias.
    expect(volumeOf(EMPTY_WORKOUT, "chest").planned).toBe(13);
    // Perna 2 × 3 e panturrilha sentada na quarta.
    expect(volumeOf(EMPTY_WORKOUT, "calves").planned).toBe(9);
  });

  it("counts indirect sets as half (leg press also works the glutes)", () => {
    const workout: Workout = { logs: { "pe-legpress": { "2026-12-09": { kg: 200, reps: 10 } } }, measures: {} };
    expect(volumeOf(workout, "quads").done).toBe(4);
    expect(volumeOf(workout, "glutes").done).toBe(2);
  });

  it("counts only what was logged in the days of the week", () => {
    const workout: Workout = {
      logs: { "pe-extensora": { "2026-12-08": { kg: 50, reps: 12 }, "2026-11-24": { kg: 50, reps: 12 } } },
      measures: {},
    };
    expect(volumeOf(workout, "quads").done).toBe(3);
    expect(volumeOf(EMPTY_WORKOUT, "quads").done).toBe(0);
  });

  it("ignores logs of exercises that left the plan", () => {
    const workout: Workout = { logs: { "xx-inexistente": { "2026-12-08": { kg: 1, reps: 1 } } }, measures: {} };
    expect(getWeeklyMuscleVolume(workout, WEEK).every((item) => item.done === 0)).toBe(true);
  });
});

describe("getConsistency", () => {
  const today = "2026-12-08";
  const session = (date: string, count: number): Workout["logs"] =>
    Object.fromEntries(
      ["pe-extensora", "pe-flexora", "pe-legpress"].slice(0, count).map((id) => [id, { [date]: { kg: 10, reps: 10 } }])
    );
  const merge = (...parts: Workout["logs"][]): Workout["logs"] => {
    const merged: Workout["logs"] = {};
    for (const part of parts) {
      for (const [id, log] of Object.entries(part)) merged[id] = { ...merged[id], ...log };
    }
    return merged;
  };

  it("plans 5 sessions in each of the 4 weeks", () => {
    expect(getConsistency(EMPTY_WORKOUT, today)).toEqual({ trained: 0, planned: 20 });
  });

  it("counts a day only with at least 3 exercises, and only inside the last 28 days", () => {
    const logs = merge(
      session("2026-12-08", 3),
      session("2026-12-05", 3),
      session("2026-12-04", 2), // meia sessão menos: não conta
      session("2026-11-10", 3) // a janela de 28 dias começa em 11/11: este fica fora
    );
    expect(getConsistency({ logs, measures: {} }, today).trained).toBe(2);
  });
});
