import { describe, expect, it } from "vitest";

import { getOffersOn, getTodayOffers, matchesQuery, type OffersFile } from "./offers.service";

const store = (id: string, offers: OffersFile["stores"][number]["offers"]) => ({
  id,
  name: id,
  place: "Centro",
  url: "https://example.com",
  offers,
});

const offer = { group: "pantry", unit: "kg", until: "2027-01-07" } as const;

describe("ofertas dos mercados", () => {
  const file: OffersFile = {
    researchedAt: "2027-01-02",
    stores: [
      store("a", [{ ...offer, name: "Café 500 g", size: 0.5, price: 20, match: "Café" }]),
      store("b", [
        { ...offer, name: "Café 250 g", size: 0.25, price: 8, match: "Café" },
        { ...offer, name: "Arroz", size: 1, price: 5, until: "2027-01-01" },
      ]),
    ],
  };

  it("compara pelo preço da unidade, não da embalagem", () => {
    const [comparison] = getOffersOn(file, "2027-01-02").comparisons;
    expect(comparison?.offers.map((item) => [item.storeId, item.unitPrice])).toEqual([
      ["b", 32],
      ["a", 40],
    ]);
    expect(comparison?.spread).toBeCloseTo(0.25);
  });

  it("tira o que já venceu", () => {
    const names = getOffersOn(file, "2027-01-02").stores.flatMap((item) => item.offers.map((entry) => entry.name));
    expect(names).not.toContain("Arroz");
    expect(getOffersOn(file, "2027-01-08").comparisons).toEqual([]);
  });

  it("procura sem acento e em qualquer ordem", () => {
    expect(matchesQuery("Café Pilão 500 g", "pilao cafe")).toBe(true);
    expect(matchesQuery("Café Pilão 500 g", "leite")).toBe(false);
  });

  it("lê o arquivo guardado", () => {
    expect(getTodayOffers("2027-01-02")).not.toBeNull();
  });
});
