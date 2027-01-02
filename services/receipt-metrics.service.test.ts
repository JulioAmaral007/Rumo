import { describe, expect, it } from "vitest";

import { EMPTY_HOUSE } from "@/schemas/house.schema";
import type { House, HousePurchase, HouseReceipt, ReceiptItem } from "@/types/house";

import { findLinkCandidates, findReceiptByKey, getReceiptStats } from "./receipt-metrics.service";

const item = (code: string, name: string, quantity: number, unitPrice: number, unit = "UN"): ReceiptItem => ({
  code,
  name,
  quantity,
  unit,
  unitPrice,
  total: Math.round(quantity * unitPrice * 100) / 100,
});

function receipt(id: string, date: string, items: ReceiptItem[], store = "12.345.678/0001-90"): HouseReceipt {
  const total = Math.round(items.reduce((sum, line) => sum + line.total, 0) * 100) / 100;
  return {
    id,
    purchaseId: `p-${id}`,
    accessKey: id.padEnd(44, "0"),
    storeName: store === "12.345.678/0001-90" ? "MERCADO A" : "MERCADO B",
    storeCnpj: store,
    date,
    total,
    items,
    createdAt: date,
  };
}

function purchase(id: string, date: string, amount: number, overrides: Partial<HousePurchase> = {}): HousePurchase {
  return { id, date, amount, category: "market", note: "", installments: 1, checkedMonths: [], createdAt: date, ...overrides };
}

const rice = (price: number) => item("1001", "ARROZ 5KG", 1, price);
const milk = (quantity: number) => item("2002", "LEITE", quantity, 5);

const house: House = {
  ...EMPTY_HOUSE,
  receipts: [
    receipt("a", "2026-10-05", [rice(24), milk(6)]),
    receipt("b", "2026-11-05", [rice(27), milk(12), item("3003", "FILE", 0.5, 20, "KG")]),
    receipt("c", "2026-12-05", [rice(30)], "98.765.432/0001-10"),
    receipt("d", "2026-12-12", [rice(30), rice(30)]),
  ],
};

describe("métricas das notas", () => {
  it("soma o período até a fatura na tela", () => {
    const stats = getReceiptStats(house, "2026-12", 2);
    // Novembro e dezembro: a nota de outubro fica de fora.
    expect(stats.receipts).toBe(3);
    expect(stats.spent).toBe(97 + 30 + 60);
    expect(stats.averageTicket).toBe(62.33);
    expect(stats.itemLines).toBe(3 + 1 + 2);
  });

  it("separa por mercado, do que mais gastou para o que menos", () => {
    const { stores } = getReceiptStats(house, "2026-12", 3);
    expect(stores.map((store) => [store.name, store.visits])).toEqual([
      ["MERCADO A", 3],
      ["MERCADO B", 1],
    ]);
  });

  it("lista o que mais pesou, com o preço médio da unidade", () => {
    const { topItems } = getReceiptStats(house, "2026-12", 3);
    // O arroz do outro mercado é outro produto: não entra na soma.
    expect(topItems[0]).toMatchObject({ name: "ARROZ 5KG", times: 3, quantity: 4, spent: 24 + 27 + 60, months: ["2026-10", "2026-11", "2026-12"] });
    const meat = topItems.find((line) => line.name === "FILE");
    expect(meat).toMatchObject({ unit: "KG", averagePrice: 20, quantity: 0.5, months: ["2026-11"] });
    // O nome do mercado só aparece onde o mesmo produto se repete.
    expect(topItems.filter((line) => line.name === "ARROZ 5KG").map((line) => line.storeName)).toEqual([
      "MERCADO A",
      "MERCADO B",
    ]);
    expect(meat?.storeName).toBeNull();
  });

  it("mostra quanto o preço mudou entre a primeira e a última vez, no mesmo mercado", () => {
    const { priceChanges } = getReceiptStats(house, "2026-12", 3);
    expect(priceChanges).toHaveLength(1);
    expect(priceChanges[0]).toMatchObject({
      name: "ARROZ 5KG",
      from: { date: "2026-10-05", price: 24 },
      to: { date: "2026-12-12", price: 30 },
    });
    expect(priceChanges[0]?.change).toBeCloseTo(0.25);
  });

  it("junta as filiais da mesma rede (mesma raiz do CNPJ) num mercado só, e compara o preço entre elas", () => {
    const branches = {
      ...EMPTY_HOUSE,
      receipts: [
        receipt("i", "2026-12-01", [rice(25)]),
        { ...receipt("j", "2026-12-10", [rice(28)], "12.345.678/0002-71"), storeName: "MERCADO A" },
      ],
    };
    const stats = getReceiptStats(branches, "2026-12", 1);
    expect(stats.stores).toEqual([
      { key: "12345678|a", name: "MERCADO A", branches: 2, visits: 2, spent: 53, averageTicket: 26.5, months: ["2026-12"] },
    ]);
    expect(stats.priceChanges[0]).toMatchObject({ from: { price: 25 }, to: { price: 28 } });
  });

  it("separa duas bandeiras do mesmo grupo, mesmo com a mesma raiz do CNPJ", () => {
    const brands = {
      ...EMPTY_HOUSE,
      receipts: [
        { ...receipt("k", "2026-12-01", [rice(25)]), storeName: "Giassi Supermercados" },
        { ...receipt("l", "2026-12-10", [rice(28)], "12.345.678/0002-71"), storeName: "COMBO ATACADISTA" },
      ],
    };
    expect(getReceiptStats(brands, "2026-12", 1).stores).toHaveLength(2);
  });

  it("não compara preço de produtos de mercados diferentes nem sem mudança", () => {
    const only = { ...house, receipts: house.receipts.slice(2, 3) };
    expect(getReceiptStats(only, "2026-12", 3).priceChanges).toEqual([]);
    const same = { ...house, receipts: [receipt("e", "2026-11-01", [rice(30)]), receipt("f", "2026-11-20", [rice(30)])] };
    expect(getReceiptStats(same, "2026-11", 1).priceChanges).toEqual([]);
  });

  it("não mistura o preço do quilo com o da unidade", () => {
    const cheese = {
      ...EMPTY_HOUSE,
      receipts: [
        receipt("k", "2026-12-01", [item("7", "QUEIJO", 1, 18, "UN")]),
        receipt("l", "2026-12-08", [item("7", "QUEIJO", 0.5, 40, "KG")]),
        receipt("m", "2026-12-15", [item("7", "QUEIJO", 0.5, 44, "KG")]),
      ],
    };
    const { priceChanges, topItems } = getReceiptStats(cheese, "2026-12", 1);
    expect(priceChanges).toHaveLength(1);
    expect(priceChanges[0]).toMatchObject({ unit: "KG", from: { price: 40 }, to: { price: 44 } });
    // Os dois são do mesmo mercado: a unidade já os separa, sem o nome da loja.
    expect(topItems.map((line) => [line.unit, line.averagePrice, line.storeName])).toEqual([
      ["KG", 42, null],
      ["UN", 18, null],
    ]);
  });

  it("devolve zeros sem notas", () => {
    expect(getReceiptStats(EMPTY_HOUSE, "2026-12", 3)).toMatchObject({ receipts: 0, spent: 0, averageTicket: 0, topItems: [] });
  });

  it("conta a nota na fatura em que a compra cai (até novembro/2026, depois do dia 26 é a seguinte)", () => {
    const late = { ...EMPTY_HOUSE, receipts: [receipt("g", "2026-11-27", [rice(10)])] };
    expect(getReceiptStats(late, "2026-11", 1).receipts).toBe(0);
    expect(getReceiptStats(late, "2026-12", 1).receipts).toBe(1);
  });
});

describe("nota repetida e compra já lançada", () => {
  it("acha a nota pela chave de acesso", () => {
    expect(findReceiptByKey(house.receipts, "b".padEnd(44, "0"))?.id).toBe("b");
    expect(findReceiptByKey(house.receipts, "z".padEnd(44, "0"))).toBeUndefined();
    // Nota sem chave (ilegível na foto) não é igual a nenhuma.
    const withoutKey = { ...receipt("h", "2026-12-01", [rice(10)]), accessKey: null };
    expect(findReceiptByKey([...house.receipts, withoutKey], null)).toBeUndefined();
  });

  const incoming = { date: "2026-12-20", total: 150.5 };
  const ids = (home: House) => findLinkCandidates(home, incoming).map((candidate) => candidate.purchase.id);

  it("oferece a compra de mercado do mesmo dia e valor, marcada como idêntica", () => {
    const withPurchase = { ...EMPTY_HOUSE, purchases: [purchase("x", "2026-12-20", 150.5)] };
    expect(findLinkCandidates(withPurchase, incoming)).toEqual([{ purchase: withPurchase.purchases[0], isExact: true }]);
  });

  it("oferece também as parecidas: até 2 dias e valor perto (arredondado ou antes do desconto)", () => {
    const purchases = [
      purchase("arredondada", "2026-12-20", 150),
      purchase("dia-seguinte", "2026-12-21", 150.5, { category: "meat" }),
      purchase("dois-dias-antes", "2026-12-18", 155),
    ];
    const candidates = findLinkCandidates({ ...EMPTY_HOUSE, purchases }, incoming);
    // A mais parecida primeiro: o mesmo dia, depois a diferença de dias, depois a de valor.
    expect(candidates.map((candidate) => [candidate.purchase.id, candidate.isExact])).toEqual([
      ["arredondada", false],
      ["dia-seguinte", false],
      ["dois-dias-antes", false],
    ]);
  });

  it("aceita a diferença de R$ 5 em nota pequena e de 5% em nota grande", () => {
    const small = { date: "2026-12-20", total: 40 };
    const smallHouse = { ...EMPTY_HOUSE, purchases: [purchase("perto", "2026-12-20", 45), purchase("longe", "2026-12-20", 45.5)] };
    expect(findLinkCandidates(smallHouse, small).map((candidate) => candidate.purchase.id)).toEqual(["perto"]);

    const big = { date: "2026-12-20", total: 400 };
    const bigHouse = { ...EMPTY_HOUSE, purchases: [purchase("perto", "2026-12-20", 420), purchase("longe", "2026-12-20", 421)] };
    expect(findLinkCandidates(bigHouse, big).map((candidate) => candidate.purchase.id)).toEqual(["perto"]);
  });

  it("em nota pequena, a diferença nunca passa de 20% do valor", () => {
    const tiny = { date: "2026-12-12", total: 8.76 };
    const tinyHouse = { ...EMPTY_HOUSE, purchases: [purchase("outra", "2026-12-14", 3.99), purchase("mesma", "2026-12-12", 8.5)] };
    expect(findLinkCandidates(tinyHouse, tiny).map((candidate) => candidate.purchase.id)).toEqual(["mesma"]);
  });

  it("ignora longe no tempo, longe no valor, outra categoria, parcelada ou já com nota", () => {
    const purchases = [
      purchase("tres-dias", "2026-12-17", 150.5),
      purchase("valor", "2026-12-20", 100),
      purchase("gasolina", "2026-12-20", 150.5, { category: "fuel" }),
      purchase("parcelada", "2026-12-20", 150.5, { installments: 3 }),
      purchase("ligada", "2026-12-20", 150.5),
    ];
    const receipts = [{ ...receipt("h", "2026-12-20", [rice(150.5)]), purchaseId: "ligada" }];
    expect(ids({ ...EMPTY_HOUSE, purchases, receipts })).toEqual([]);
  });

  it("mostra no máximo 3", () => {
    const purchases = ["a", "b", "c", "d"].map((id) => purchase(id, "2026-12-20", 150));
    expect(ids({ ...EMPTY_HOUSE, purchases })).toHaveLength(3);
  });
});
