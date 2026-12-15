import { describe, expect, it } from "vitest";

import {
  getDividendStartDate,
  getLatestFetchDate,
  getNextFetchDate,
  isDividendFetchDay,
  isDividendPath,
  isFromCurrentWindow,
  secondsUntilNextFetch,
} from "./brapi-schedule.service";

/** Instante em horário de Brasília (UTC−3). */
function at(date: string, time = "12:00:00"): number {
  return Date.parse(`${date}T${time}-03:00`);
}

describe("dia de busca", () => {
  it("só os dias 5 e 26 liberam a busca", () => {
    expect(isDividendFetchDay(at("2026-12-05"))).toBe(true);
    expect(isDividendFetchDay(at("2026-12-26"))).toBe(true);
    expect(isDividendFetchDay(at("2026-12-15"))).toBe(false);
    expect(isDividendFetchDay(at("2026-12-04"))).toBe(false);
  });

  it("o dia vira à meia-noite de Brasília, não à de UTC", () => {
    // 23:30 do dia 4 em Brasília já é dia 5 em UTC.
    expect(isDividendFetchDay(at("2026-12-04", "23:30:00"))).toBe(false);
    expect(isDividendFetchDay(at("2026-12-05", "00:00:00"))).toBe(true);
    expect(isDividendFetchDay(at("2026-12-05", "23:59:59"))).toBe(true);
  });
});

describe("janela", () => {
  it("o último dia de busca é hoje, ou o mais recente que passou", () => {
    expect(getLatestFetchDate(at("2026-12-05"))).toBe("2026-12-05");
    expect(getLatestFetchDate(at("2026-12-15"))).toBe("2026-12-05");
    expect(getLatestFetchDate(at("2026-12-26"))).toBe("2026-12-26");
    expect(getLatestFetchDate(at("2026-12-31"))).toBe("2026-12-26");
  });

  it("antes do dia 5, o último foi o 26 do mês anterior (inclusive na virada do ano)", () => {
    expect(getLatestFetchDate(at("2026-12-02"))).toBe("2026-11-26");
    expect(getLatestFetchDate(at("2027-01-02"))).toBe("2026-12-26");
  });

  it("o próximo dia de busca é sempre depois de hoje", () => {
    expect(getNextFetchDate(at("2026-12-05"))).toBe("2026-12-26");
    expect(getNextFetchDate(at("2026-12-15"))).toBe("2026-12-26");
    expect(getNextFetchDate(at("2026-12-26"))).toBe("2027-01-05");
    expect(getNextFetchDate(at("2026-12-02"))).toBe("2026-12-05");
  });

  it("uma resposta é da janela atual se veio no dia de busca ou depois", () => {
    const now = at("2026-12-15");
    expect(isFromCurrentWindow(at("2026-12-05", "00:01:00"), now)).toBe(true);
    expect(isFromCurrentWindow(at("2026-12-10"), now)).toBe(true);
    expect(isFromCurrentWindow(at("2026-12-04", "23:59:00"), now)).toBe(false);
    expect(isFromCurrentWindow(at("2026-11-26"), now)).toBe(false);
  });

  it("conta os segundos até a meia-noite do próximo dia de busca", () => {
    expect(secondsUntilNextFetch(at("2026-12-25", "00:00:00"))).toBe(24 * 60 * 60);
    expect(secondsUntilNextFetch(at("2026-12-25", "23:00:00"))).toBe(60 * 60);
  });
});

describe("início dos proventos", () => {
  it("não muda dentro da janela, mesmo na virada do mês", () => {
    expect(getDividendStartDate(at("2026-12-26"))).toBe("2026-01-01");
    expect(getDividendStartDate(at("2027-01-02"))).toBe("2026-01-01");
    expect(getDividendStartDate(at("2027-01-05"))).toBe("2026-02-01");
  });
});

describe("endpoints", () => {
  it("reconhece os de proventos e deixa as cotações de fora", () => {
    expect(isDividendPath("/api/v2/stocks/dividends")).toBe(true);
    expect(isDividendPath("/api/v2/fii/dividends")).toBe(true);
    expect(isDividendPath("/api/v2/funds/dividends")).toBe(true);
    expect(isDividendPath("/api/v2/stocks/quote")).toBe(false);
  });
});
