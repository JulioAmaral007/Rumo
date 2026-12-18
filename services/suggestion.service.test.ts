import { describe, expect, it } from "vitest";

import { suggestionFileSchema } from "@/schemas/suggestion.schema";
import type { Suggestion, SuggestionBatch } from "@/types/suggestion";

import { getMargin, pickBatch, rankSuggestions, getRankPosition } from "./suggestion.service";

function priced(kind: "stock" | "fii", ticker: string, price: number, dividends: number | null): Suggestion {
  return {
    kind,
    ticker,
    name: ticker,
    price,
    dividends,
    eps: null,
    bvps: null,
    reason: "motivo",
    risks: "riscos",
    facts: [],
    sources: [],
  };
}

const stock = (ticker: string, price: number, dividends: number | null) => priced("stock", ticker, price, dividends);
const fii = (ticker: string, price: number, dividends: number) => priced("fii", ticker, price, dividends);

const BATCH: SuggestionBatch = { researchedAt: "2026-12-15", items: [] };

describe("pickBatch", () => {
  const suggestions = { "2026-10": BATCH, "2026-12": BATCH };

  it("usa a pesquisa do mês", () => {
    expect(pickBatch(suggestions, "2026-12")?.month).toBe("2026-12");
  });

  it("sem a do mês, usa a mais recente de antes", () => {
    expect(pickBatch(suggestions, "2026-11")?.month).toBe("2026-10");
  });

  it("não usa pesquisa de um mês futuro", () => {
    expect(pickBatch(suggestions, "2026-09")).toBeNull();
  });
});

describe("rankSuggestions", () => {
  it("ordena ações pela maior margem de segurança e deixa as sem preço teto por último", () => {
    // O menor valor entre Bazin (3 ÷ 0,06 = 50) e Gordon (3 × 1,05 ÷ 0,07 = 45) é o do Gordon.
    const batch: SuggestionBatch = {
      researchedAt: "2026-12-15",
      items: [stock("SEMDIV3", 10, null), stock("CARA3", 30, 3), stock("BARA3", 10, 3)],
    };
    const [group] = rankSuggestions(batch, new Set());
    expect(group.items.map((item) => item.suggestion.kind === "stock" && item.suggestion.ticker)).toEqual([
      "BARA3",
      "CARA3",
      "SEMDIV3",
    ]);
    expect(group.items.map((item) => item.position)).toEqual([1, 2, 3]);
    expect(getMargin(group.items[0])).toBeCloseTo(1 - 10 / 45);
    expect(getMargin(group.items[2])).toBeNull();
  });

  it("FII usa os métodos de fundo e marca o que já está na carteira", () => {
    const batch: SuggestionBatch = { researchedAt: "2026-12-15", items: [fii("MXRF11", 10, 1.2)] };
    const [group] = rankSuggestions(batch, new Set(["MXRF11"]));
    expect(group.kind).toBe("fii");
    expect(group.items[0].isOwned).toBe(true);
    expect(group.items[0].ceiling?.methods.map((method) => method.id)).toEqual(["dyMonthly", "dyAnnual", "pvp"]);
    // 1,2 ÷ 10% = 12 no anual; o mensal (0,1 ÷ 0,8% = 12,5) é maior; sem VP o P/VP não conta.
    expect(group.items[0].ceiling?.lowest?.value).toBe(12);
  });

  it("não devolve grupos vazios", () => {
    expect(rankSuggestions(BATCH, new Set())).toEqual([]);
  });
});

describe("suggestionFileSchema", () => {
  const file = (items: unknown[]) => ({ app: "rumo-suggestions", version: 1, month: "2026-12", researchedAt: "2026-12-15", items });

  it("aceita uma pesquisa válida e completa os campos opcionais", () => {
    const parsed = suggestionFileSchema.safeParse(
      file([{ kind: "stock", ticker: "bbas3", name: "Banco", price: 25, reason: "a", risks: "b" }])
    );
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.items[0]).toMatchObject({ ticker: "BBAS3", dividends: null, facts: [] });
  });

  it("recusa mais de cinco por classe", () => {
    const items = Array.from({ length: 6 }, (_, index) => ({
      kind: "fii",
      ticker: `FII${index}11`,
      name: "x",
      price: 10,
      reason: "a",
      risks: "b",
    }));
    expect(suggestionFileSchema.safeParse(file(items)).success).toBe(false);
  });

  it("recusa o mesmo código duas vezes", () => {
    const item = { kind: "etf", ticker: "IVVB11", name: "x", price: 10, reason: "a", risks: "b" };
    expect(suggestionFileSchema.safeParse(file([item, item])).success).toBe(false);
  });
});

describe("getRankPosition", () => {
  it("põe a cotação na régua de 60% de margem até o teto", () => {
    expect(getRankPosition(0.5)).toBeCloseTo(16.67, 1);
    expect(getRankPosition(0.22)).toBeCloseTo(63.3, 1);
    expect(getRankPosition(0)).toBe(100);
  });

  it("encosta nas pontas quando passa da escala", () => {
    expect(getRankPosition(0.9)).toBe(0);
    expect(getRankPosition(-0.3)).toBe(100);
  });
});
