import { describe, expect, it } from "vitest";

import { getDividendYears } from "@/services/dividend-history.service";
import type { DividendPayment } from "@/types/asset";

const pay = (month: string | null, amount: number, upcoming = false): DividendPayment => ({
  assetId: "a",
  ticker: "MXRF11",
  label: null,
  amount,
  detail: null,
  paymentDate: null,
  month,
  upcoming,
});

describe("getDividendYears", () => {
  it("soma por ano e mostra zerado o ano sem provento", () => {
    const years = getDividendYears([pay("2024-03", 1.1), pay("2024-12", 2.2), pay("2026-01", 5)], "2026-12-29");
    expect(years).toEqual([
      { year: 2024, amount: 3.3 },
      { year: 2025, amount: 0 },
      { year: 2026, amount: 5 },
    ]);
  });

  it("deixa de fora o que ainda não foi pago ou não tem data", () => {
    expect(getDividendYears([pay("2026-12", 9, true), pay(null, 9)], "2026-12-29")).toEqual([]);
  });

  it("fica só com os últimos anos quando são muitos", () => {
    const years = getDividendYears([pay("2010-01", 1), pay("2026-01", 1)], "2026-12-29");
    expect(years).toHaveLength(8);
    expect(years[0]).toEqual({ year: 2019, amount: 0 });
  });
});
