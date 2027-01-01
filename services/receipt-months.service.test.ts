import { describe, expect, it } from "vitest";

import { formatReceiptMonths, getReceiptMonths } from "./receipt-months.service";

describe("os meses das notas", () => {
  it("junta as datas por fatura, sem repetir e em ordem", () => {
    expect(getReceiptMonths(["2027-01-03", "2026-12-20", "2027-01-15"])).toEqual(["2026-12", "2027-01"]);
    // Até novembro/2026 a fatura fechava no dia 26: a nota do dia 27 é de dezembro.
    expect(getReceiptMonths(["2026-11-26", "2026-11-27"])).toEqual(["2026-11", "2026-12"]);
  });

  it("cita os meses, e resume os que vêm em sequência", () => {
    expect(formatReceiptMonths([])).toBe("");
    expect(formatReceiptMonths(["2026-12"])).toBe("dez");
    expect(formatReceiptMonths(["2026-12", "2027-01"])).toBe("dez e jan");
    expect(formatReceiptMonths(["2026-10", "2026-12"])).toBe("out e dez");
    expect(formatReceiptMonths(["2026-11", "2026-12", "2027-01"])).toBe("nov a jan");
    expect(formatReceiptMonths(["2026-08", "2026-10", "2026-11", "2026-12"])).toBe("ago e out a dez");
  });
});
