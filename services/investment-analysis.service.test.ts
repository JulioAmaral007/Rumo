import { describe, expect, it } from "vitest";

import type { Asset } from "@/types/asset";

import { estimateSaleTax, getPerformance } from "./asset-performance.service";
import {
  getAllocationChecks,
  summarizeAssets,
  summarizeContributions,
  summarizeDividends,
} from "./asset.service";
import { buildAnalysisPrompt, type AnalysisInput } from "./investment-analysis.service";
import { summarizePortfolio } from "./investment.service";
import { getReserveCheck } from "./overview.service";

const asset: Asset = {
  id: "a",
  assetClass: "stock",
  ticker: "PETR4",
  internationalKind: null,
  operations: [{ id: "1", date: "2026-11-05", type: "buy", quantity: 10, price: 30 }],
  manualPrice: null,
  manualDividends: {},
};

function makeInput(overrides: Partial<AnalysisInput> = {}): AnalysisInput {
  const summary = summarizeAssets([asset], new Map([["PETR4", { symbol: "PETR4", name: null, price: 33, changePercent: null, time: null }]]));
  const reserve = summarizePortfolio(
    { cdiRate: 13.65, cdiPercent: 115, items: [{ id: "r", name: "Caixinha", balances: { "2026-12": 700 } }] },
    "2026-12"
  );
  const coverage = {
    saved: 700,
    assetsAtCost: 300,
    fixedMonthly: 500,
    commitmentMonthly: 600,
    savedMonths: 1.4,
    withAssetsMonths: 2,
    commitmentMonths: 1.17,
    hasAnything: true,
  };
  return {
    today: "2026-12-09",
    assets: [asset],
    summary,
    reserve,
    rates: { cdiRate: 13.65, cdiPercent: 115 },
    limits: getAllocationChecks(summary, reserve.total),
    dividends: summarizeDividends([], "2026-12"),
    contributions: summarizeContributions([asset], "2026-12"),
    coverage,
    reserveCheck: getReserveCheck(coverage),
    performance: getPerformance([asset], summary, [], 13.65, "2026-12-09"),
    tax: estimateSaleTax(summary, "2026-12-09"),
    quotesReference: null,
    describeClass: () => "Ações",
    ...overrides,
  };
}

describe("buildAnalysisPrompt", () => {
  const prompt = buildAnalysisPrompt(makeInput());

  it("traz o papel, o pedido e o formato da resposta em volta dos dados", () => {
    expect(prompt).toContain("investidor sênior");
    expect(prompt).toContain("## O que quero de você");
    expect(prompt).toContain("## Como responder");
    expect(prompt.indexOf("## Minha carteira hoje")).toBeGreaterThan(prompt.indexOf("## Seu papel"));
  });

  it("mostra a posição com a fatia do patrimônio (ativos mais reserva)", () => {
    // 10 × 33 = 330 de ativos, 700 de reserva: 1.030 no total, e a ação é 32,0% dele.
    expect(prompt).toContain("Patrimônio: R$ 1.030,00");
    expect(prompt).toContain("| Ações | PETR4 | 10 | R$ 30,00 | R$ 33,00 | Cotação | R$ 330,00 | 32,0% | R$ 30,00 (+10,0%) |");
    expect(prompt).toContain("| Reserva a CDI | R$ 700,00 |");
  });

  it("marca o limite que a carteira não cumpre", () => {
    expect(prompt).toContain("| Cada ação | no máximo 5,0% | 32,0% | FORA | PETR4 (32,0%); parar de comprar e aportar");
  });

  it("inclui o piso da reserva entre os limites, com as parcelas", () => {
    // 6 × (500 de fixos + 100 de parcelas) − 700 guardados.
    expect(prompt).toContain(
      "| Reserva de emergência (meses de gastos fixos mais parcelas) | no mínimo 6 meses | 1,17 meses | FORA | guardar mais R$ 2.900,00 a CDI |"
    );
  });

  it("compara o resultado com o CDI e estima o imposto de uma venda total", () => {
    expect(prompt).toContain("Resultado total dos ativos");
    expect(prompt).toContain("o CDI a 100% teria dado");
    expect(prompt).toContain("IR estimado se vendesse tudo hoje: R$ 4,50 (PETR4 R$ 4,50)");
    // Um mês de prazo: não dá para anualizar.
    expect(prompt).toContain("curto demais para anualizar");
  });

  it("diz que o yield é desconhecido sem proventos, em vez de zero", () => {
    expect(prompt).toContain("yield desconhecido, não zero");
  });

  it("não deixa o pipe de um nome quebrar a tabela", () => {
    const named = buildAnalysisPrompt(
      makeInput({ reserve: summarizePortfolio({ cdiRate: 13, cdiPercent: 100, items: [{ id: "r", name: "CDB | Banco", balances: { "2026-12": 100 } }] }, "2026-12") })
    );
    expect(named).toContain("| CDB / Banco |");
  });
});
