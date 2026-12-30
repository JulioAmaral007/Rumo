import { describe, expect, it } from "vitest";

import { parseQuantity } from "@/lib/decimal";

describe("parseQuantity", () => {
  it("lê o ponto como milhar só quando pode ser milhar", () => {
    expect(parseQuantity("1.000")).toBe(1000);
    expect(parseQuantity("12.345.678")).toBe(12345678);
    expect(parseQuantity("1.234,5")).toBe(1234.5);
  });

  it("um número que começa com zero é uma fração, com ponto ou vírgula", () => {
    expect(parseQuantity("0.350")).toBe(0.35);
    expect(parseQuantity("0,350")).toBe(0.35);
    expect(parseQuantity("0.005")).toBe(0.005);
    expect(parseQuantity("0.00012345")).toBe(0.00012345);
  });

  it("devolve NaN para o que não é número", () => {
    expect(parseQuantity("abc")).toBeNaN();
    expect(parseQuantity("0.350.000")).toBeNaN();
  });
});
