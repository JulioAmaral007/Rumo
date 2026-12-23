import { describe, expect, it } from "vitest";

import { postureLogId } from "@/lib/workout/posture";
import type { Workout, WorkoutLogEntry } from "@/types/workout";

import { describeSets, getTrainedDates } from "./workout.service";

const done = (kg: number | null, reps: number): WorkoutLogEntry => ({ sets: [{ kg, reps }], note: null });

describe("getTrainedDates", () => {
  it("não conta como treino o dia em que só a postura foi marcada", () => {
    const workout: Workout = {
      logs: {
        "pe-extensora": {
          "2026-12-21": done(40, 10),
          // Só uma anotação não é treinar.
          "2026-12-23": { sets: [], note: "banco ocupado" },
        },
        [postureLogId("stretch")]: {
          "2026-12-21": done(null, 1),
          "2026-12-22": done(null, 1),
        },
      },
      measures: {},
    };

    expect([...getTrainedDates(workout)]).toEqual(["2026-12-21"]);
  });
});

describe("describeSets", () => {
  it("junta as repetições quando a carga é a mesma e separa as séries quando muda", () => {
    expect(describeSets([{ kg: 27.5, reps: 10 }, { kg: 27.5, reps: 9 }])).toBe("27,5 kg × 10, 9");
    expect(describeSets([{ kg: 30, reps: 8 }, { kg: 32.5, reps: 6 }])).toBe("30 kg × 8 · 32,5 kg × 6");
    expect(describeSets([{ kg: 0, reps: 12 }, { kg: 0, reps: 10 }])).toBe("12, 10 rep.");
    expect(describeSets([])).toBe("só anotação");
  });
});
