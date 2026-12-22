import { describe, expect, it } from "vitest";

import { postureLogId } from "@/lib/workout/posture";
import type { Workout } from "@/types/workout";

import { getTrainedDates } from "./workout.service";

describe("getTrainedDates", () => {
  it("não conta como treino o dia em que só a postura foi marcada", () => {
    const workout: Workout = {
      logs: {
        "pe-extensora": { "2026-12-21": { kg: 40, reps: 10 } },
        [postureLogId("stretch")]: {
          "2026-12-21": { kg: null, reps: 1 },
          "2026-12-22": { kg: null, reps: 1 },
        },
      },
      measures: {},
    };

    expect([...getTrainedDates(workout)]).toEqual(["2026-12-21"]);
  });
});
