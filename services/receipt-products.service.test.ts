import { describe, expect, it } from "vitest";

import type { HouseReceipt, ReceiptItem } from "@/types/house";

import type { HouseWeek } from "./house-summary.service";
import { classifyProduct } from "./product-group.service";
import { getGroupBreakdown, getPriceAlerts, getStoreComparison, getWeekMixes } from "./receipt-products.service";

const item = (code: string, name: string, quantity: number, unitPrice: number, unit = "UN"): ReceiptItem => ({
  code,
  name,
  quantity,
  unit,
  unitPrice,
  total: Math.round(quantity * unitPrice * 100) / 100,
});

const CNPJ_A = "12.345.678/0001-90";
const CNPJ_B = "98.765.432/0001-10";

function receipt(id: string, date: string, items: ReceiptItem[], cnpj = CNPJ_A): HouseReceipt {
  return {
    id,
    purchaseId: `p-${id}`,
    accessKey: id.padEnd(44, "0"),
    storeName: cnpj === CNPJ_A ? "MERCADO A" : "MERCADO B",
    storeCnpj: cnpj,
    date,
    total: Math.round(items.reduce((sum, line) => sum + line.total, 0) * 100) / 100,
    items,
    createdAt: date,
  };
}

describe("tipo do produto", () => {
  it.each([
    ["FILE PEITO FRANGO KG", "meat"],
    ["OVOS BRANCOS 12UN", "meat"],
    ["LEITE UHT INTEGRAL 1L", "dairy"],
    ["QJO MUSS FATIADO", "dairy"],
    ["CREME DE LEITE 200G", "dairy"],
    ["DETERG LIQ YPE 500ML", "cleaning"],
    ["AGUA SANITARIA 2L", "cleaning"],
    ["CREME DENTAL COLGATE", "cleaning"],
    ["PAPEL HIGIENICO 12UN", "cleaning"],
    ["AGUA MINERAL 1,5L", "drinks"],
    ["REFRIGERANTE COCA COLA 2L", "drinks"],
    ["BANANA PRATA KG", "produce"],
    ["TOMATE KG", "produce"],
    ["ARROZ TIPO 1 5KG", "pantry"],
    ["SAL REFINADO 1KG", "pantry"],
    ["PÃO FRANCÊS KG", "pantry"],
    ["SALADA MISTA", "other"],
    ["PRODUTO QUALQUER", "other"],
  ])("%s é %s", (name, group) => {
    expect(classifyProduct(name)).toBe(group);
  });
});

describe("gasto por tipo de produto", () => {
  const receipts = [
    receipt("a", "2026-12-05", [item("1", "FILE FRANGO KG", 1, 20, "KG"), item("2", "LEITE 1L", 4, 5), item("3", "ARROZ 5KG", 1, 20)]),
    receipt("b", "2026-12-12", [item("1", "FILE FRANGO KG", 1, 20, "KG"), item("9", "XYZ", 1, 20)]),
  ];

  it("soma por tipo, do maior para o menor, com a parte e o produto que mais pesou", () => {
    const groups = getGroupBreakdown(receipts);
    expect(groups.map((group) => [group.group, group.spent])).toEqual([
      ["meat", 40],
      ["dairy", 20],
      ["pantry", 20],
      ["other", 20],
    ]);
    expect(groups[0]).toMatchObject({ lines: 2, top: { name: "FILE FRANGO KG", spent: 40 } });
    expect(groups[0]?.share).toBeCloseTo(0.4);
    expect(groups.reduce((sum, group) => sum + group.share, 0)).toBeCloseTo(1);
  });

  it("não devolve nada sem notas", () => {
    expect(getGroupBreakdown([])).toEqual([]);
  });
});

describe("comida da semana por produto", () => {
  const week = (number: number, start: string, end: string): HouseWeek => ({ number, start, end, spent: 0, status: "past" });
  const receipts = [
    receipt("a", "2026-12-02", [item("1", "FILE FRANGO KG", 1, 30, "KG"), item("2", "LEITE 1L", 2, 5)]),
    receipt("b", "2026-12-14", [item("3", "ARROZ 5KG", 1, 25)]),
  ];

  it("separa cada semana por tipo e pula a que não tem nota", () => {
    const mixes = getWeekMixes(receipts, [week(1, "2026-11-27", "2026-12-05"), week(2, "2026-12-06", "2026-12-12"), week(3, "2026-12-13", "2026-12-19")]);
    expect(mixes.map((mix) => mix.number)).toEqual([1, 3]);
    expect(mixes[0]).toMatchObject({ covered: 40 });
    expect(mixes[0]?.groups.map((group) => [group.group, group.spent])).toEqual([
      ["meat", 30],
      ["dairy", 10],
    ]);
    expect(mixes[1]?.groups).toEqual([{ group: "pantry", spent: 25, share: 1 }]);
  });
});

describe("aviso de preço que subiu", () => {
  const rice = (price: number, code = "1") => item(code, "ARROZ 5KG", 1, price);

  it("compara a última compra com a anterior e ordena pelo que mais subiu", () => {
    const alerts = getPriceAlerts([
      receipt("a", "2026-10-05", [rice(20), item("2", "FEIJAO 1KG", 1, 8)]),
      receipt("b", "2026-11-05", [rice(30), item("2", "FEIJAO 1KG", 1, 8.5)]),
      receipt("c", "2026-12-05", [rice(33), item("2", "FEIJAO 1KG", 1, 10)]),
    ]);
    // O arroz subiu 10% da penúltima para a última (e não 65% desde a primeira); o feijão, 17,6%.
    expect(alerts.map((alert) => alert.name)).toEqual(["FEIJAO 1KG", "ARROZ 5KG"]);
    expect(alerts[1]).toMatchObject({ previous: { date: "2026-11-05", price: 30 }, latest: { date: "2026-12-05", price: 33 } });
    expect(alerts[1]?.change).toBeCloseTo(0.1);
  });

  it("ignora o que baixou, subiu pouco, tem uma compra só ou é de outro mercado", () => {
    expect(
      getPriceAlerts([
        receipt("a", "2026-11-05", [rice(30), item("2", "FEIJAO 1KG", 1, 10)]),
        receipt("b", "2026-12-05", [rice(25), item("2", "FEIJAO 1KG", 1, 10.2)]),
        receipt("c", "2026-12-06", [rice(40)], CNPJ_B),
      ])
    ).toEqual([]);
  });

  it("não mistura unidades diferentes", () => {
    const alerts = getPriceAlerts([
      receipt("a", "2026-11-05", [item("7", "TOMATE", 1, 5, "UN")]),
      receipt("b", "2026-12-05", [item("7", "TOMATE", 1, 9, "KG")]),
    ]);
    expect(alerts).toEqual([]);
  });
});

describe("comparação entre mercados", () => {
  const receipts = [
    receipt("a", "2026-11-05", [item("1", "ARROZ 5KG", 1, 28), item("2", "LEITE 1L", 1, 5)]),
    receipt("b", "2026-12-05", [item("1", "ARROZ 5KG", 1, 30), item("2", "LEITE 1L", 1, 5)]),
    receipt("c", "2026-12-07", [item("9", "Arroz  5kg", 1, 24), item("8", "LEITE 1L", 1, 6), item("7", "SÓ AQUI", 1, 3)], CNPJ_B),
  ];

  it("une o mesmo produto pelo nome, usa a última nota de cada mercado e ordena pela diferença", () => {
    const comparison = getStoreComparison(receipts);
    // O leite custa 5 e 6 (20%); o arroz, 30 e 24 (25%). "SÓ AQUI" só existe num mercado.
    expect(comparison.compared).toBe(2);
    expect(comparison.products.map((product) => product.name)).toEqual(["ARROZ 5KG", "LEITE 1L"]);
    expect(comparison.products[0]?.prices.map((price) => [price.storeName, price.price])).toEqual([
      ["MERCADO B", 24],
      ["MERCADO A", 30],
    ]);
    expect(comparison.products[0]?.spread).toBeCloseTo(0.25);
    // Cada um é o mais barato em um produto: empata, e o nome desempata.
    expect(comparison.stores).toEqual([
      { key: "12345678", name: "MERCADO A", cheapest: 1 },
      { key: "98765432", name: "MERCADO B", cheapest: 1 },
    ]);
  });

  it("não compara com um mercado só nem preço igual", () => {
    expect(getStoreComparison(receipts.slice(0, 2))).toEqual({ stores: [], compared: 0, products: [] });
    const same = [receipt("a", "2026-12-05", [item("1", "LEITE 1L", 1, 5)]), receipt("b", "2026-12-06", [item("2", "LEITE 1L", 1, 5)], CNPJ_B)];
    expect(getStoreComparison(same).compared).toBe(0);
  });
});
