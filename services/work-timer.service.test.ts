import { describe, expect, it } from "vitest";

import { formatClock } from "@/lib/hours";

import {
  getDayElapsedMs,
  getElapsedMs,
  getElapsedValue,
  getGoalMinuteOfDay,
  getGoalProgress,
  getSecondsOfDay,
  getWorkedMinutes,
} from "./work-timer.service";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const GOAL = 4 * 60;
const at = (hours: number, minutes = 0, seconds = 0) => hours * 3600 + minutes * 60 + seconds;

describe("tempo desde a hora em que começou", () => {
  it("conta do início até agora", () => {
    expect(getElapsedMs(8 * 60, at(10, 15, 7))).toBe(2 * HOUR + 15 * MINUTE + 7_000);
  });

  it("continua contando depois da meta do período", () => {
    expect(getElapsedMs(8 * 60, at(15))).toBe(7 * HOUR);
  });

  it("sem início, ou com um início que ainda não chegou, é zero", () => {
    expect(getElapsedMs(null, at(10))).toBe(0);
    expect(getElapsedMs(11 * 60, at(10))).toBe(0);
  });

  it("lê as horas do relógio local", () => {
    expect(getSecondsOfDay(new Date(2026, 11, 15, 9, 30, 5))).toBe(at(9, 30, 5));
  });
});

describe("horas entre início e parada", () => {
  it("devolve os minutos trabalhados", () => {
    expect(getWorkedMinutes(8 * 60, 11 * 60 + 45)).toBe(225);
  });

  it("recusa uma parada que não é depois do início", () => {
    expect(getWorkedMinutes(8 * 60, 8 * 60)).toBeNull();
    expect(getWorkedMinutes(8 * 60, 7 * 60)).toBeNull();
  });
});

describe("meta do período", () => {
  it("mostra quanto falta", () => {
    expect(getGoalProgress(2 * HOUR + 30 * MINUTE, GOAL)).toMatchObject({
      ratio: 2.5 / 4,
      remainingMinutes: 90,
      reached: false,
    });
  });

  it("bate a meta com a barra cheia", () => {
    expect(getGoalProgress(4 * HOUR, GOAL)).toMatchObject({
      ratio: 1,
      remainingMinutes: 0,
      reached: true,
      extraMinutes: 0,
    });
  });

  it("depois da meta a barra fica cheia e o excedente aparece", () => {
    expect(getGoalProgress(4 * HOUR + 25 * MINUTE, GOAL)).toMatchObject({ ratio: 1, reached: true, extraMinutes: 25 });
  });

  it("sem meta não há progresso nem meta batida", () => {
    expect(getGoalProgress(HOUR, 0)).toMatchObject({ ratio: 0, reached: false });
  });
});

describe("hora em que a meta fecha", () => {
  it("de manhã, é o início mais a meta do período", () => {
    expect(getGoalMinuteOfDay(8 * 60 + 15, 0, GOAL)).toBe(12 * 60 + 15);
  });

  it("à tarde, desconta o que a manhã já fez da jornada", () => {
    expect(getGoalMinuteOfDay(13 * 60, 3 * 60 + 30, 8 * 60)).toBe(17 * 60 + 30);
    expect(getGoalMinuteOfDay(13 * 60, 5 * 60, 8 * 60)).toBe(16 * 60);
  });

  it("não há hora sem início, com a jornada já feita de manhã ou depois da meia-noite", () => {
    expect(getGoalMinuteOfDay(null, 0, GOAL)).toBeNull();
    expect(getGoalMinuteOfDay(18 * 60, 8 * 60, 8 * 60)).toBeNull();
    expect(getGoalMinuteOfDay(20 * 60, 0, GOAL)).toBeNull();
  });
});

describe("dinheiro do tempo contado", () => {
  it("multiplica o tempo pelo valor da hora", () => {
    expect(getElapsedValue(2 * HOUR + 30 * MINUTE, 24)).toBe(60);
    expect(getElapsedValue(90_000, 24)).toBe(0.6);
  });

  it("é zero sem tempo contado ou sem valor da hora", () => {
    expect(getElapsedValue(0, 24)).toBe(0);
    expect(getElapsedValue(HOUR, 0)).toBe(0);
  });
});

describe("relógio", () => {
  it("formata horas, minutos e segundos", () => {
    expect(formatClock(0)).toBe("00:00:00");
    expect(formatClock(2 * HOUR + 15 * MINUTE + 7_999)).toBe("02:15:07");
  });
});

describe("getDayElapsedMs", () => {
  it("continues from the time the morning stopped at", () => {
    expect(getDayElapsedMs(240, 0)).toBe(4 * 3_600_000);
    expect(getDayElapsedMs(240, 60_000)).toBe(4 * 3_600_000 + 60_000);
    expect(getDayElapsedMs(0, 1000)).toBe(1000);
  });
});
