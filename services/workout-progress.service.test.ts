import { describe, expect, it } from "vitest";

import { getSheetProgress, type ProgressLine } from "./workout-progress.service";

const line = (sets: number, restSeconds: number, logged: [number | null, number | null][] = []): ProgressLine => ({
  exercise: { sets, restSeconds },
  entry: logged.length > 0 ? { sets: logged.map(([kg, reps]) => ({ kg, reps })) } : undefined,
});

describe("getSheetProgress", () => {
  it("soma as séries previstas e o tempo com o descanso de cada exercício", () => {
    // 4 × (150 + 45) + 3 × (90 + 45) = 1185 s, quase 20 min.
    expect(getSheetProgress([line(4, 150), line(3, 90)])).toEqual({
      done: 0,
      planned: 7,
      minutesLeft: 20,
      liftedKg: 0,
    });
  });

  it("conta a carga de todas as séries, e uma série a mais não adianta o percurso", () => {
    const progress = getSheetProgress([line(2, 60, [[30, 10], [30, 8], [20, 10]]), line(3, 60)]);
    expect(progress.done).toBe(2);
    expect(progress.liftedKg).toBe(740);
  });

  it("série sem carga ou sem repetições não soma carga", () => {
    expect(getSheetProgress([line(3, 60, [[null, 12], [40, null]])]).liftedKg).toBe(0);
  });

  it("só chega a zero com a ficha completa", () => {
    expect(getSheetProgress([line(1, 60)]).minutesLeft).toBe(5);
    expect(getSheetProgress([line(1, 60, [[10, 10]])]).minutesLeft).toBe(0);
  });
});
