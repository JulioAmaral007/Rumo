import { describe, expect, it } from "vitest";

import type { ReceiptReading } from "@/schemas/receipt-photo.schema";

import {
  cnpjFromAccessKey,
  finishReceipt,
  getTotalGap,
  isValidAccessKey,
  resolveUnitPrice,
  toReceiptDraft,
  type ReceiptDraft,
} from "./receipt-photo.service";

// Chave inventada, com o dígito verificador certo (o último): SC, 12/2026, CNPJ 12.345.678/0001-90, modelo 65.
const KEY = "42261212345678000190650030000000011000000001";
const TODAY = "2026-12-19";

function reading(overrides: Partial<ReceiptReading> = {}): ReceiptReading {
  return {
    isReceipt: true,
    storeName: "  Mercado   do Bairro ",
    storeCnpj: "99.999.999/0001-99",
    accessKey: KEY.replace(/(\d{4})/g, "$1 ").trim(),
    date: "2026-12-18",
    total: 30.88,
    items: [
      { code: "123", name: "Arroz 5 kg", quantity: 1, unit: "un", unitPrice: 27.9, total: 27.9, unsure: false },
      { code: null, name: "Banana", quantity: 0.452, unit: "KG", unitPrice: 6.59, total: 2.98, unsure: true },
    ],
    ...overrides,
  };
}

describe("isValidAccessKey", () => {
  it("aceita a chave com o dígito verificador certo", () => {
    expect(isValidAccessKey(KEY)).toBe(true);
  });

  it("recusa um dígito lido errado e o tamanho errado", () => {
    expect(isValidAccessKey(`${KEY.slice(0, 10)}9${KEY.slice(11)}`)).toBe(false);
    expect(isValidAccessKey(KEY.slice(0, 43))).toBe(false);
  });
});

describe("cnpjFromAccessKey", () => {
  it("tira o CNPJ de dentro da chave", () => {
    expect(cnpjFromAccessKey(KEY)).toBe("12.345.678/0001-90");
  });

  it("não tira nada de uma chave que não confere", () => {
    expect(cnpjFromAccessKey(`${KEY.slice(0, 43)}7`)).toBe("");
  });
});

describe("resolveUnitPrice", () => {
  it("fica com o preço lido quando a conta fecha", () => {
    expect(resolveUnitPrice(0.452, 2.98, 6.59)).toBe(6.59);
  });

  it("refaz o preço quando a quantidade ou o total mudou", () => {
    expect(resolveUnitPrice(2, 10, 6.59)).toBe(5);
    expect(resolveUnitPrice(3, 10, null)).toBe(3.33);
  });
});

describe("toReceiptDraft", () => {
  it("arruma os textos, a chave e o CNPJ da chave", () => {
    const draft = toReceiptDraft(reading(), TODAY);
    expect(draft.storeName).toBe("Mercado do Bairro");
    expect(draft.accessKey).toBe(KEY);
    // O da chave vale mais que o lido no cabeçalho.
    expect(draft.storeCnpj).toBe("12.345.678/0001-90");
    expect(draft.items.map((item) => item.unit)).toEqual(["UN", "KG"]);
    expect(draft.items[1]?.unsure).toBe(true);
    expect(draft.isDateRead).toBe(true);
  });

  it("sem chave legível, guarda o CNPJ lido", () => {
    const draft = toReceiptDraft(reading({ accessKey: "4226 1212" }), TODAY);
    expect(draft.accessKey).toBe("");
    expect(draft.storeCnpj).toBe("99.999.999/0001-99");
  });

  it("data ilegível ou no futuro vira hoje, marcada para conferir", () => {
    for (const date of [null, "2026-13-01", "2027-01-02"]) {
      const draft = toReceiptDraft(reading({ date }), TODAY);
      expect(draft.date).toBe(TODAY);
      expect(draft.isDateRead).toBe(false);
    }
  });

  it("sem total, soma os itens; linha sem valor fica zerada e marcada", () => {
    const draft = toReceiptDraft(
      reading({
        total: null,
        items: [
          { code: null, name: "Café", quantity: 2, unit: null, unitPrice: 9.25, total: null, unsure: false },
          { code: null, name: "Pão", quantity: null, unit: null, unitPrice: null, total: null, unsure: false },
        ],
      }),
      TODAY
    );
    expect(draft.items.map((item) => item.total)).toEqual([18.5, 0]);
    expect(draft.items.map((item) => item.unsure)).toEqual([false, true]);
    expect(draft.total).toBe(18.5);
  });

  it("descarta linhas sem nome e descontos (valor negativo)", () => {
    const draft = toReceiptDraft(
      reading({
        items: [
          { code: null, name: "  ", quantity: 1, unit: null, unitPrice: 1, total: 1, unsure: false },
          { code: null, name: "Desconto", quantity: 1, unit: null, unitPrice: null, total: -3, unsure: false },
          { code: null, name: "Leite", quantity: 1, unit: null, unitPrice: 4.5, total: 4.5, unsure: false },
        ],
      }),
      TODAY
    );
    expect(draft.items.map((item) => item.name)).toEqual(["Leite"]);
  });
});

describe("getTotalGap", () => {
  it("ignora o arredondamento e mostra a diferença de verdade", () => {
    const items = [{ total: 10 }, { total: 5.02 }];
    expect(getTotalGap({ items, total: 15 })).toBe(0);
    expect(getTotalGap({ items, total: 12 })).toBe(3.02);
  });
});

describe("finishReceipt", () => {
  const draft = (): ReceiptDraft => toReceiptDraft(reading(), TODAY);

  it("monta a nota a guardar", () => {
    const result = finishReceipt(draft(), TODAY);
    expect(result.receipt).toMatchObject({ accessKey: KEY, storeCnpj: "12.345.678/0001-90", total: 30.88 });
    expect(result.receipt?.items).toHaveLength(2);
  });

  it("sem chave, guarda null", () => {
    expect(finishReceipt({ ...draft(), accessKey: "" }, TODAY).receipt?.accessKey).toBeNull();
  });

  it("recusa chave que não confere, data no futuro, total zero e lista vazia", () => {
    expect(finishReceipt({ ...draft(), accessKey: `${KEY.slice(0, 43)}7` }, TODAY).error).toMatch(/chave/);
    expect(finishReceipt({ ...draft(), date: "2026-12-20" }, TODAY).error).toMatch(/data/);
    expect(finishReceipt({ ...draft(), total: 0 }, TODAY).error).toMatch(/total/);
    expect(finishReceipt({ ...draft(), items: [] }, TODAY).error).toMatch(/item/);
  });
});
