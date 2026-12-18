import { describe, expect, it } from "vitest";

import {
  calculatePriceCeiling,
  METHODS_BY_ASSET,
  parseDecimalInput,
  countChecklist,
  getGordonSensitivity,
  type PriceCeilingInput,
} from "./price-ceiling.service";

/** O exemplo da calculadora da brapi. */
const EXAMPLE: PriceCeilingInput = {
  price: 32,
  dividends: 2.4,
  minYield: 6,
  eps: 4,
  bvps: 20,
  requiredReturn: 12,
  growth: 5,
  monthlyDividend: 0.9,
  monthlyYield: 0.8,
  targetPvp: 0.9,
};

function byId(result: ReturnType<typeof calculatePriceCeiling>, id: string) {
  const method = result.methods.find((item) => item.id === id);
  if (!method) throw new Error(`método ${id} não existe`);
  return method;
}

describe("calculatePriceCeiling", () => {
  it("bate com o exemplo da brapi", () => {
    const result = calculatePriceCeiling(EXAMPLE);

    expect(byId(result, "bazin").value).toBe(40);
    expect(byId(result, "bazin").margin).toBeCloseTo(0.2, 5);
    expect(byId(result, "bazin").upside).toBeCloseTo(0.25, 5);

    expect(byId(result, "graham").value).toBe(42.43);
    expect(byId(result, "graham").margin).toBeCloseTo(0.246, 2);
    expect(byId(result, "graham").upside).toBeCloseTo(0.326, 2);

    expect(byId(result, "gordon").value).toBe(36);
    expect(byId(result, "gordon").margin).toBeCloseTo(0.111, 3);
    expect(byId(result, "gordon").upside).toBeCloseTo(0.125, 3);
  });

  it("o menor valor é o do método mais conservador", () => {
    const { lowest } = calculatePriceCeiling(EXAMPLE);
    expect(lowest?.id).toBe("gordon");
    expect(lowest?.value).toBe(36);
  });

  it("margem negativa quando a cotação passa do valor", () => {
    const result = calculatePriceCeiling({ ...EXAMPLE, price: 50 });
    expect(byId(result, "bazin").margin).toBeCloseTo(-0.25, 5);
    expect(byId(result, "bazin").upside).toBeCloseTo(-0.2, 5);
  });

  it("sem cotação calcula o valor, mas não a margem", () => {
    const result = calculatePriceCeiling({ ...EXAMPLE, price: null });
    expect(byId(result, "bazin").value).toBe(40);
    expect(byId(result, "bazin").margin).toBeNull();
    expect(byId(result, "bazin").upside).toBeNull();
  });

  it("Graham não tem resultado com prejuízo ou patrimônio negativo", () => {
    expect(byId(calculatePriceCeiling({ ...EXAMPLE, eps: -1 }), "graham").value).toBeNull();
    expect(byId(calculatePriceCeiling({ ...EXAMPLE, bvps: -5 }), "graham").value).toBeNull();
    expect(byId(calculatePriceCeiling({ ...EXAMPLE, eps: -1 }), "graham").missing).not.toBeNull();
  });

  it("Gordon exige retorno maior que o crescimento", () => {
    expect(byId(calculatePriceCeiling({ ...EXAMPLE, growth: 12 }), "gordon").value).toBeNull();
    expect(byId(calculatePriceCeiling({ ...EXAMPLE, growth: 15 }), "gordon").value).toBeNull();
    // Crescimento negativo é permitido: dividendos encolhendo.
    expect(byId(calculatePriceCeiling({ ...EXAMPLE, growth: -2 }), "gordon").value).toBe(16.8);
  });

  it("o menor valor ignora os métodos sem resultado", () => {
    const result = calculatePriceCeiling({ ...EXAMPLE, growth: 20 });
    expect(byId(result, "gordon").value).toBeNull();
    expect(result.lowest?.id).toBe("bazin");
  });

  it("sem nenhum número, nada tem resultado", () => {
    const empty: PriceCeilingInput = {
      price: null,
      dividends: null,
      minYield: null,
      eps: null,
      bvps: null,
      requiredReturn: null,
      growth: null,
      monthlyDividend: null,
      monthlyYield: null,
      targetPvp: null,
    };
    const result = calculatePriceCeiling(empty);
    expect(result.lowest).toBeNull();
    expect(result.methods.every((method) => method.value === null && method.missing !== null)).toBe(true);
  });

  it("dividend yield zero não divide por zero", () => {
    expect(byId(calculatePriceCeiling({ ...EXAMPLE, minYield: 0 }), "bazin").value).toBeNull();
  });
});

describe("por tipo de papel", () => {
  it("FII calcula yield mensal, yield anual e P/VP, e o menor valor é o do P/VP no exemplo", () => {
    // Exemplo do texto: 0,90 ÷ 0,8% = 112,50; 10,80 ÷ 10% = 108; VP 100 × 0,90 = 90.
    const fiiExample = { ...EXAMPLE, price: 95, dividends: 10.8, minYield: 10, bvps: 100 };
    const result = calculatePriceCeiling(fiiExample, METHODS_BY_ASSET.fii);
    expect(result.methods.map((method) => method.id)).toEqual(["dyMonthly", "dyAnnual", "pvp"]);
    expect(byId(result, "dyMonthly").value).toBe(112.5);
    expect(byId(result, "dyAnnual").value).toBe(108);
    expect(byId(result, "pvp").value).toBe(90);
    expect(result.lowest?.id).toBe("pvp");
  });

  it("P/VP sem VP não tem resultado e não disputa o menor", () => {
    const result = calculatePriceCeiling({ ...EXAMPLE, dividends: 10.8, minYield: 10, bvps: null }, METHODS_BY_ASSET.fii);
    expect(byId(result, "pvp").value).toBeNull();
    expect(result.lowest?.id).toBe("dyAnnual");
  });

  it("ação calcula os três", () => {
    expect(calculatePriceCeiling(EXAMPLE, METHODS_BY_ASSET.stock).methods).toHaveLength(3);
  });
});

describe("countChecklist", () => {
  it("separa o que passou, o que pede atenção e o que falta verificar", () => {
    expect(countChecklist(["pass", "warn", undefined, "pass", undefined])).toEqual({
      pass: 2,
      warn: 1,
      pending: 2,
      total: 5,
    });
  });

  it("sem indicadores não quebra", () => {
    expect(countChecklist([])).toEqual({ pass: 0, warn: 0, pending: 0, total: 0 });
  });
});

describe("método tirado da conta", () => {
  it("mostra o valor, mas o menor vem dos outros", () => {
    const result = calculatePriceCeiling(EXAMPLE, METHODS_BY_ASSET.stock, ["gordon"]);
    expect(byId(result, "gordon").value).toBe(36);
    expect(byId(result, "gordon").isIgnored).toBe(true);
    expect(result.lowest?.id).toBe("bazin");
  });
});

describe("getGordonSensitivity", () => {
  it("calcula o Gordon com o crescimento menor, o atual e o maior", () => {
    const rows = getGordonSensitivity(EXAMPLE);
    expect(rows.map((row) => row.growth)).toEqual([3, 5, 7]);
    expect(rows[1].value).toBe(byId(calculatePriceCeiling(EXAMPLE), "gordon").value);
    expect((rows[2].value ?? 0) > (rows[0].value ?? 0)).toBe(true);
  });

  it("deixa sem valor o crescimento que alcança o retorno exigido", () => {
    expect(getGordonSensitivity({ ...EXAMPLE, growth: 10 })[2].value).toBeNull();
  });

  it("sem crescimento não há o que comparar", () => {
    expect(getGordonSensitivity({ ...EXAMPLE, growth: null })).toEqual([]);
  });
});

describe("parseDecimalInput", () => {
  it("lê vírgula e ponto", () => {
    expect(parseDecimalInput("2,40")).toBe(2.4);
    expect(parseDecimalInput("2.40")).toBe(2.4);
    expect(parseDecimalInput("  6 ")).toBe(6);
    expect(parseDecimalInput("-1,5")).toBe(-1.5);
  });

  it("vazio ou que não é número vira null", () => {
    expect(parseDecimalInput("")).toBeNull();
    expect(parseDecimalInput("abc")).toBeNull();
    expect(parseDecimalInput("1,2,3")).toBeNull();
    expect(parseDecimalInput("-")).toBeNull();
  });
});
