import { describe, expect, it } from "vitest";

import type { Asset } from "@/types/asset";
import type { SurplusPlan } from "@/types/overview";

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
  const summary = summarizeAssets([asset], new Map([["PETR4", { symbol: "PETR4", name: null, price: 33, changePercent: null, time: null, source: "brapi" }]]));
  const reserve = summarizePortfolio(
    { cdiRate: 13.65, cdiPercent: 115, items: [{ id: "r", name: "Caixinha", balances: { "2026-12": 700 } }] },
    "2026-12"
  );
  const coverage = {
    saved: 700,
    assetsAtCost: 300,
    fixedMonthly: 500,
    monthlyDeposit: 0,
    commitmentMonthly: 600,
    savedMonths: 1.4,
    withAssetsMonths: 2,
    commitmentMonths: 1.17,
    commitmentWithAssetsMonths: 1.67,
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
    surplus: null,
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

  it("diz o objetivo fixo: acumular patrimônio e se aposentar", () => {
    expect(prompt).toContain("- Objetivo: acumular patrimônio para me aposentar.");
  });

  it("deixa a linha do horizonte para preencher quando ele não vem", () => {
    expect(prompt).toContain("- Horizonte e tolerância a perdas: (preencha antes de enviar.");
  });

  it("põe o horizonte digitado numa linha só", () => {
    const withHorizon = buildAnalysisPrompt(makeInput({ horizon: "  Aposentar em 25 anos,\n aceito cair 20%  " }));
    expect(withHorizon).toContain("- Horizonte e tolerância a perdas: Aposentar em 25 anos, aceito cair 20%\n");
    expect(withHorizon).not.toContain("preencha antes de enviar");
  });

  it("sem salário conhecido, não inventa quanto há para aportar", () => {
    expect(prompt).toContain("## Dinheiro disponível para novos aportes");
    expect(prompt).toContain("Não assuma um valor");
  });

  it("usa a fatia de investir do card da sobra como o dinheiro para aportar", () => {
    const surplus: SurplusPlan = {
      month: "2026-12",
      surplus: 1122.03,
      isClosed: false,
      held: 0,
      heldFor: null,
      divisible: 1122.03,
      stage: "ready",
      shares: [
        { bucket: "invest", percent: 50, amount: 561.03, usedBySingles: 0 },
        { bucket: "buffer", percent: 30, amount: 336.6, usedBySingles: 0 },
        { bucket: "free", percent: 20, amount: 224.4, usedBySingles: 0 },
      ],
      investPlanned: 561.03,
      singles: 0,
      missing: 0,
      saved: 3611.89,
      reserveGoal: { months: 3, amount: 7270.05, isReached: false },
      hoursToCover: null,
    };
    const withSurplus = buildAnalysisPrompt(makeInput({ surplus }));
    expect(withSurplus).toContain("- Sobra de dezembro: R$ 1.122,03 (o que já foi ganho menos fixos e parcelas, ciclo aberto).");
    expect(withSurplus).toContain("| Folgas e gastos do ano | R$ 336,60 | 30% |");
    expect(withSurplus).toContain(
      "**Para aportar em dezembro: R$ 561,03 em investimentos de longo prazo.**"
    );

    const building = buildAnalysisPrompt(
      makeInput({
        surplus: {
          ...surplus,
          stage: "building",
          shares: [{ bucket: "free", percent: 100, amount: 1122.03, usedBySingles: 0 }],
        },
      })
    );
    expect(building).toContain("**Em dezembro nada desta sobra vai para investimentos de longo prazo.**");
  });

  it("sem sobra no mês, diz que não há dinheiro novo", () => {
    const shortfall = buildAnalysisPrompt(
      makeInput({
        surplus: {
          month: "2026-12",
          surplus: -200,
          isClosed: false,
          held: 0,
          heldFor: null,
          divisible: 0,
          stage: "building",
          shares: [],
          investPlanned: 0,
          singles: 0,
          missing: 200,
          saved: 0,
          reserveGoal: null,
          hoursToCover: 9,
        },
      })
    );
    expect(shortfall).toContain("Em dezembro não sobra nada: faltam R$ 200,00 para fechar as contas.");
  });

  it("não deixa o pipe de um nome quebrar a tabela", () => {
    const named = buildAnalysisPrompt(
      makeInput({ reserve: summarizePortfolio({ cdiRate: 13, cdiPercent: 100, items: [{ id: "r", name: "CDB | Banco", balances: { "2026-12": 100 } }] }, "2026-12") })
    );
    expect(named).toContain("| CDB / Banco |");
  });
});
