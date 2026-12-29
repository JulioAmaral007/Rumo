import { describe, expect, it } from "vitest";

import { convertDollars, getGainOverInflation, getRealReturn } from "./economy.service";

describe("getGainOverInflation", () => {
  it("tira do rendimento o que a inflação come do valor guardado", () => {
    // R$ 10.000 perdem R$ 550 para uma inflação de 5,5%.
    expect(getGainOverInflation(10_000, 1_300, 5.5)).toBe(750);
  });

  it("fica negativo quando o rendimento não acompanha a inflação", () => {
    expect(getGainOverInflation(10_000, 400, 5.5)).toBe(-150);
  });
});

describe("getRealReturn", () => {
  it("desconta a inflação da taxa, sem só subtrair", () => {
    expect(getRealReturn(13.65, 5.5)).toBeCloseTo(0.07725, 5);
    expect(getRealReturn(5, 5)).toBe(0);
  });
});

describe("convertDollars", () => {
  it("converte e arredonda aos centavos", () => {
    expect(convertDollars(500, 5.6691)).toBe(2834.55);
    expect(convertDollars(10.33, 5.6691)).toBe(58.56);
  });
});
