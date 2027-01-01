import { describe, expect, it } from "vitest";

import { EMPTY_HOUSE } from "@/schemas/house.schema";
import type { HousePurchase, LinkedHouse } from "@/types/house";

import { summarizeMonth } from "./expense.service";
import { describeHouseShare, isHouseShare, withHouseShare } from "./house-share.service";

const TODAY = "2026-12-27";

const purchase = (id: string, date: string, amount: number): HousePurchase => ({
  id,
  date,
  category: "market",
  amount,
  note: "",
  installments: 1,
  checkedMonths: [],
  createdAt: "2026-11-01T00:00:00.000Z",
});

const linkOf = (purchases: HousePurchase[], startMonth = "2026-11"): LinkedHouse => ({
  houseId: null,
  house: { ...EMPTY_HOUSE, purchases, settings: { ...EMPTY_HOUSE.settings, paid: { "2026-11": [1], "2026-12": [0] } } },
  person: 1,
  startMonth,
});

const LINK = linkOf([purchase("nov", "2026-11-10", 1000), purchase("dez", "2026-12-10", 600)]);
const shareIn = (link: LinkedHouse, month: string) => summarizeMonth(withHouseShare([], link, TODAY), month).fixed[0];

describe("parte da casa nos gastos", () => {
  it("usa a metade real nos meses fechados", () => {
    expect(shareIn(LINK, "2026-11")?.amount).toBe(500);
  });

  it("usa na fatura aberta o maior valor entre ela e a última fechada", () => {
    expect(shareIn(LINK, "2026-12")?.amount).toBe(500);
    expect(describeHouseShare(LINK, "2026-12", TODAY)).toBe(
      "Estimativa, pelo valor de novembro: a fatura da casa fecha em 31/12",
    );
    const link = linkOf([purchase("nov", "2026-11-10", 1000), purchase("dez", "2026-12-10", 1400)]);
    expect(shareIn(link, "2026-12")?.amount).toBe(700);
    expect(describeHouseShare(link, "2026-12", TODAY)).toBe("Até agora: a fatura da casa fecha em 31/12");
  });

  it("estima os meses seguintes pelo último mês fechado enquanto a fatura aberta não passa dele", () => {
    expect(shareIn(LINK, "2027-01")?.amount).toBe(500);
    expect(shareIn(LINK, "2027-10")?.amount).toBe(500);
    expect(describeHouseShare(LINK, "2027-01", TODAY)).toBe("Estimativa, pelo valor de novembro");
  });

  it("estima pela fatura aberta quando ela já passou do último mês fechado", () => {
    const link = linkOf([purchase("nov", "2026-11-10", 1000), purchase("dez", "2026-12-10", 1400)]);
    expect(shareIn(link, "2027-01")?.amount).toBe(700);
    expect(shareIn(link, "2027-10")?.amount).toBe(700);
    expect(describeHouseShare(link, "2027-01", TODAY)).toBe("Estimativa, pelo valor de dezembro");
  });

  it("estima pela fatura aberta quando a casa ainda não tinha nada no mês fechado", () => {
    expect(shareIn(linkOf([purchase("dez", "2026-12-10", 600)]), "2027-01")?.amount).toBe(300);
  });

  it("só conta a partir do mês do vínculo", () => {
    const link = linkOf(LINK.house.purchases, "2026-12");
    expect(shareIn(link, "2026-11")).toBeUndefined();
    expect(shareIn(link, "2026-12")?.amount).toBe(500);
    expect(shareIn(linkOf(LINK.house.purchases, "2027-03"), "2027-02")).toBeUndefined();
    expect(shareIn(linkOf(LINK.house.purchases, "2027-03"), "2027-03")?.amount).toBe(500);
  });

  it("segue o pago da própria pessoa", () => {
    expect(shareIn(LINK, "2026-11")?.paid).toBe(true);
    expect(shareIn(LINK, "2026-12")?.paid).toBe(false);
  });

  it("não muda nada sem vínculo ou com a casa vazia", () => {
    expect(withHouseShare([], null, TODAY)).toEqual([]);
    expect(withHouseShare([], linkOf([]), TODAY)).toEqual([]);
    expect(withHouseShare([], LINK, TODAY).every(isHouseShare)).toBe(true);
  });
});
