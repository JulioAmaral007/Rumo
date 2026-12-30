import { describe, expect, it } from "vitest";

import {
  getAllocationChecks,
  getConcentration,
  getFetchedDividend,
  getOutdatedPrices,
  previewOperation,
  previewWealth,
  summarizeAssets,
  getHolding,
  getPositionStart,
  summarizeContributions,
} from "@/services/asset.service";
import type { AllocationCheck, Asset, AssetClass, AssetPosition, AssetSummary } from "@/types/asset";
import type { Quote } from "@/types/market";

function asset(ticker: string, assetClass: AssetClass, operations: Asset["operations"]): Asset {
  return { id: ticker, assetClass, ticker, internationalKind: null, operations, manualPrice: null, manualDividends: {} };
}

const buy = (date: string, quantity: number, price: number): Asset["operations"][number] => ({
  id: `${date}-${quantity}`,
  date,
  type: "buy",
  quantity,
  price,
});

describe("aportes por mês", () => {
  const assets = [
    asset("PETR4", "stock", [buy("2026-09-10", 10, 30), buy("2026-11-05", 5, 40)]),
    asset("MXRF11", "fii", [buy("2026-10-02", 100, 10), buy("2026-11-20", 50, 10)]),
  ];

  it("soma as compras de todos os ativos em cada mês, nos 12 meses até o escolhido", () => {
    const summary = summarizeContributions(assets, "2026-11");
    expect(summary.history).toHaveLength(12);
    expect(summary.history[0].month).toBe("2025-12");
    expect(summary.history.at(-1)).toMatchObject({ month: "2026-11", bought: 700 });
    expect(summary.history.find((item) => item.month === "2026-09")?.bought).toBe(300);
    expect(summary.history.find((item) => item.month === "2026-10")?.bought).toBe(1000);
    expect(summary.total).toBe(2000);
  });

  it("a média conta só os meses desde a primeira operação", () => {
    const summary = summarizeContributions(assets, "2026-11");
    expect(summary).toMatchObject({ activeMonths: 3, average: 666.67, buyingMonths: 3 });
  });

  it("conta os meses seguidos com compra, até o mês escolhido", () => {
    expect(summarizeContributions(assets, "2026-11").streak).toBe(3);
    expect(summarizeContributions(assets, "2026-12").streak).toBe(0);
    expect(summarizeContributions(assets, "2026-10").streak).toBe(2);
  });

  it("não conta vendas como aporte, mas as registra no mês", () => {
    const sold = asset("VALE3", "stock", [
      buy("2026-11-01", 10, 50),
      { id: "s", date: "2026-11-15", type: "sell", quantity: 4, price: 60 },
    ]);
    expect(summarizeContributions([sold], "2026-11").history.at(-1)).toMatchObject({ bought: 500, sold: 240 });
  });

  it("comprar com o dinheiro de uma venda não é dinheiro novo: a média desconta as vendas", () => {
    const sale = { id: "s", date: "2026-11-10", type: "sell" as const, quantity: 10, price: 78 };
    const sold = asset("VALE3", "stock", [buy("2026-10-05", 10, 100), sale]);
    const rebought = asset("ITUB4", "stock", [buy("2026-11-11", 10, 78)]);
    // 1000 de fora em outubro; os 780 de novembro vieram da venda.
    expect(summarizeContributions([sold, rebought], "2026-11")).toMatchObject({ total: 1780, average: 500 });
    // Vender mais do que comprou no período não vira aporte negativo.
    const old = asset("PETR4", "stock", [buy("2025-01-05", 10, 100), { ...sale, price: 200 }]);
    expect(summarizeContributions([old], "2026-11").average).toBe(0);
  });

  it("antes da primeira operação não há média", () => {
    expect(summarizeContributions(assets, "2026-08")).toMatchObject({ activeMonths: 0, average: 0, total: 0 });
  });
});

describe("posição", () => {
  const sell = (date: string, quantity: number) => ({ id: `s-${date}`, date, type: "sell" as const, quantity, price: 10 });

  it("guarda as oito casas de uma fração de cripto", () => {
    const { quantity, cost } = getHolding([buy("2026-12-01", 0.00012345, 500_000)]);
    expect(quantity).toBe(0.00012345);
    expect(quantity * 500_000).toBeCloseTo(cost, 6);
  });

  it("começa na compra que a abriu, e recomeça depois de vender tudo", () => {
    expect(getPositionStart([buy("2026-01-10", 10, 5), sell("2026-02-10", 4), buy("2026-03-10", 1, 5)])).toBe("2026-01-10");
    expect(getPositionStart([buy("2026-01-10", 10, 5), sell("2026-02-10", 10), buy("2026-03-10", 1, 5)])).toBe("2026-03-10");
    expect(getPositionStart([buy("2026-01-10", 10, 5), sell("2026-02-10", 10)])).toBeNull();
  });
});

describe("concentração", () => {
  function position(ticker: string, assetClass: AssetClass, value: number): AssetPosition {
    return {
      asset: asset(ticker, assetClass, [buy("2026-01-01", 1, value)]),
      quantity: 1,
      averagePrice: value,
      invested: value,
      price: value,
      priceSource: "quote",
      quote: null,
      value,
      gain: 0,
      gainShare: 0,
    };
  }
  function summaryOf(positions: AssetPosition[]): AssetSummary {
    const value = positions.reduce((total, item) => total + item.value, 0);
    return {
      groups: [{ assetClass: "stock", positions, value, invested: value }],
      closed: [],
      invested: value,
      value,
      gain: 0,
      atCost: 0,
    };
  }

  it("avisa quando um ativo passa de 30% do valor", () => {
    const result = getConcentration(
      summaryOf([
        position("PETR4", "stock", 5000),
        position("VALE3", "stock", 2000),
        position("MXRF11", "fii", 2000),
        position("ITUB4", "stock", 1000),
      ])
    );
    expect(result).toMatchObject({ ticker: "PETR4", share: 0.5, value: 5000 });
  });

  it("não avisa com a carteira equilibrada", () => {
    const equal = ["PETR4", "VALE3", "ITUB4", "WEGE3"].map((ticker) => position(ticker, "stock", 2500));
    expect(getConcentration(summaryOf(equal))).toBeNull();
  });

  it("não avisa com menos de quatro ativos: a divisão já deixa um deles grande", () => {
    const three = [position("PETR4", "stock", 9000), position("VALE3", "stock", 500), position("MXRF11", "fii", 500)];
    expect(getConcentration(summaryOf(three))).toBeNull();
  });

  it("o Tesouro pesado não acende o aviso", () => {
    const result = getConcentration(
      summaryOf([
        position("Selic 2029", "treasury", 8000),
        position("PETR4", "stock", 1000),
        position("VALE3", "stock", 500),
        position("MXRF11", "fii", 500),
      ])
    );
    expect(result).toBeNull();
  });
});

describe("criptoativos", () => {
  const quote: Quote = { symbol: "BTC", name: null, price: 540_000, changePercent: null, time: null, source: "mercado-bitcoin" };

  it("valem o preço automático, e o digitado só quando ele não vem", () => {
    const bitcoin = { ...asset("BTC", "crypto", [buy("2026-12-01", 0.0025, 500_000)]), manualPrice: { price: 520_000, date: "2026-12-07" } };
    const quoted = summarizeAssets([bitcoin], new Map([["BTC", quote]]));
    expect(quoted.value).toBe(1350);
    expect(quoted.groups[0]?.positions[0]?.priceSource).toBe("quote");
    const summary = summarizeAssets([bitcoin], new Map());
    expect(summary.value).toBe(1300);
    expect(summary.invested).toBe(1250);
    expect(summary.groups[0]?.assetClass).toBe("crypto");
    expect(summary.groups[0]?.positions[0]?.priceSource).toBe("manual");
  });

  it("o exterior continua pelo preço digitado, mesmo com o código de uma cripto", () => {
    const abroad = { ...asset("BTC", "international", [buy("2026-12-01", 1, 100)]), manualPrice: { price: 120, date: "2026-12-07" } };
    expect(summarizeAssets([abroad], new Map([["BTC", quote]])).value).toBe(120);
  });

  it("sem preço digitado, fica ao custo", () => {
    const summary = summarizeAssets([asset("BTC", "crypto", [buy("2026-12-01", 0.0025, 500_000)])], new Map());
    expect(summary.value).toBe(1250);
    expect(summary.atCost).toBe(1);
  });
});

describe("preços desatualizados", () => {
  const typed = (ticker: string, date: string): Asset => ({
    ...asset(ticker, "international", [buy("2026-01-01", 1, 100)]),
    manualPrice: { price: 120, date },
  });

  it("separa o que está pelo preço médio do que foi digitado há mais de 30 dias", () => {
    const summary = summarizeAssets(
      [asset("BTC", "crypto", [buy("2026-01-01", 1, 100)]), typed("VOO", "2026-11-07"), typed("AAPL", "2026-11-08")],
      new Map()
    );
    // 30 dias antes de 08/12 é 08/11: esse ainda vale.
    expect(getOutdatedPrices(summary, "2026-12-08")).toEqual({ atCost: ["BTC"], stale: ["VOO"] });
  });
});

describe("limites da carteira", () => {
  /** Uma carteira com um ativo por linha, cada um pelo valor dado (compra de 1 unidade, sem cotação). */
  function portfolio(items: [string, AssetClass, number][], savings = 0): AllocationCheck[] {
    const assets = items.map(([ticker, assetClass, value]) => asset(ticker, assetClass, [buy("2026-01-01", 1, value)]));
    return getAllocationChecks(summarizeAssets(assets, new Map()), savings);
  }
  const byId = (checks: AllocationCheck[], id: AllocationCheck["id"]) => {
    const check = checks.find((item) => item.id === id);
    if (!check) throw new Error(`sem o limite ${id}`);
    return check;
  };

  it("sem ativos não há o que medir, nem com dinheiro guardado", () => {
    expect(portfolio([])).toEqual([]);
    expect(portfolio([], 1000)).toEqual([]);
  });

  it("diz quanto aportar, sem vender: fora do que passou do teto, ou na classe para chegar ao piso", () => {
    // Ações 400 de 1000, teto de 30%. Aportando Z fora: 400 / (1000 + Z) = 0,3 → Z ≈ 333,33.
    const checks = portfolio([
      ["PETR4", "stock", 400],
      ["IVVB11", "etf", 600],
    ]);
    // O centavo sobe. Os ETFs (600) seguem acima de 10% mesmo se o aporte for na reserva.
    expect(byId(checks, "stock").fix).toEqual({ contribute: 333.34, reserveBreaksFloor: false });
    // O piso: internacionais 0 de 1000, precisa de X com (0 + X) / (1000 + X) = 0,1 → 111,11.
    const low = portfolio([["PETR4", "stock", 300], ["MXRF11", "fii", 700]]);
    expect(byId(low, "international").fix).toEqual({ contribute: 111.12, reserveBreaksFloor: false });
    // Quem cumpre não tem o que ajustar.
    expect(byId(checks, "international").fix).toBeNull();
    expect(byId(checks, "fii").fix).toBeNull();
  });

  it("nos limites por ativo, o aporte que resolve o maior resolve todos", () => {
    const checks = portfolio([
      ["PETR4", "stock", 150],
      ["VALE3", "stock", 120],
      ["IVVB11", "etf", 730],
    ]);
    // O teto de 5% são 50: PETR4 e VALE3 passaram. Aportando: 150 / 0,05 − 1000 = 2000 resolve os dois.
    expect(byId(checks, "single-stock").offenders.map((item) => item.ticker)).toEqual(["PETR4", "VALE3"]);
    expect(byId(checks, "single-stock").fix).toEqual({ contribute: 2000, reserveBreaksFloor: false });
    expect(byId(checks, "single-fii").fix).toBeNull();
  });

  it("avisa quando o aporte na reserva ou no Tesouro derrubaria os internacionais abaixo do piso", () => {
    // Ações 600 de 1000 pedem 1000 de aporte: os 150 de ETF cairiam de 15% para 7,5% da carteira.
    const checks = portfolio([
      ["PETR4", "stock", 600],
      ["IVVB11", "etf", 150],
      ["Selic 2029", "treasury", 250],
    ]);
    expect(byId(checks, "stock").fix?.reserveBreaksFloor).toBe(true);
  });

  it("o aporte sobe para o centavo de cima, e segui-lo devolve ao limite", () => {
    // 400 / 0,3 − 1000,02 = 333,3133: o ajuste é 333,32; 333,31 ainda deixaria fora.
    const over = portfolio([["PETR4", "stock", 400], ["IVVB11", "etf", 600.02]]);
    expect(byId(over, "stock").fix?.contribute).toBe(333.32);
    const followed = portfolio([["PETR4", "stock", 400], ["IVVB11", "etf", 600.02], ["Selic 2029", "treasury", 333.32]]);
    expect(byId(followed, "stock").isOk).toBe(true);
    const short = portfolio([["PETR4", "stock", 400], ["IVVB11", "etf", 600.02], ["Selic 2029", "treasury", 333.31]]);
    expect(byId(short, "stock").isOk).toBe(false);
  });

  it("a imprecisão da divisão não tira do limite quem está exatamente nele", () => {
    // 1,23 é 30% de 4,10, mas a divisão em ponto flutuante passa de 0,3.
    expect(byId(portfolio([["PETR4", "stock", 1.23], ["IVVB11", "etf", 2.87]]), "stock").isOk).toBe(true);
  });

  it("o guardado a CDI entra na base de todos os percentuais, sem pertencer a nenhuma classe", () => {
    // Só com os ativos (1000): ações a 40%, acima do teto. Com 1000 guardados a base vai a 2000 e ficam em 20%.
    const items: [string, AssetClass, number][] = [
      ["PETR4", "stock", 400],
      ["IVVB11", "etf", 600],
    ];
    expect(byId(portfolio(items), "stock").isOk).toBe(false);
    const withSavings = portfolio(items, 1000);
    expect(byId(withSavings, "stock").share).toBeCloseTo(0.2);
    expect(byId(withSavings, "stock").isOk).toBe(true);
    // O piso dos internacionais mede o ETF sobre a base maior: 600 de 2000 = 30%.
    expect(byId(withSavings, "international").share).toBeCloseTo(0.3);
    // A fatia de cada ação também: 400 de 2000 = 20%, ainda acima de 5%.
    expect(byId(withSavings, "single-stock").share).toBeCloseTo(0.2);
    expect(byId(withSavings, "single-stock").isOk).toBe(false);
  });

  it("ações e FIIs somam por categoria: ações até 30%, FIIs até 15%", () => {
    const checks = portfolio([
      ["PETR4", "stock", 200],
      ["VALE3", "stock", 150],
      ["MXRF11", "fii", 150],
      ["IVVB11", "etf", 500],
    ]);
    expect(byId(checks, "stock").share).toBeCloseTo(0.35);
    expect(byId(checks, "stock").isOk).toBe(false);
    expect(byId(checks, "fii").share).toBeCloseTo(0.15);
    expect(byId(checks, "fii").isOk).toBe(true);
    const moreFii = portfolio([["MXRF11", "fii", 160], ["IVVB11", "etf", 840]]);
    expect(byId(moreFii, "fii").isOk).toBe(false);
  });

  it("exatamente no teto está dentro", () => {
    const checks = portfolio([
      ["PETR4", "stock", 300],
      ["IVVB11", "etf", 700],
    ]);
    expect(byId(checks, "stock").isOk).toBe(true);
  });

  it("internacionais precisam de pelo menos 10%, e ETF conta como internacional", () => {
    const low = portfolio([
      ["VOO", "international", 50],
      ["IVVB11", "etf", 40],
      ["PETR4", "stock", 910],
    ]);
    expect(byId(low, "international").share).toBeCloseTo(0.09);
    expect(byId(low, "international").isOk).toBe(false);
    const enough = portfolio([
      ["VOO", "international", 50],
      ["IVVB11", "etf", 50],
      ["PETR4", "stock", 900],
    ]);
    expect(byId(enough, "international").isOk).toBe(true);
    // Só ETF já cumpre o piso.
    expect(byId(portfolio([["IVVB11", "etf", 100]]), "international").isOk).toBe(true);
    // Sem nenhum, o piso não é cumprido.
    expect(byId(portfolio([["PETR4", "stock", 100]]), "international").isOk).toBe(false);
  });

  it("o ouro fica fora do piso dos internacionais, dito pelo nome", () => {
    const checks = portfolio([
      ["GOLD11", "etf", 100],
      ["IVVB11", "etf", 50],
      ["PETR4", "stock", 850],
    ]);
    const international = byId(checks, "international");
    expect(international.share).toBeCloseTo(0.05);
    expect(international.isOk).toBe(false);
    expect(international.excluded).toEqual([{ ticker: "GOLD11", share: 0.1 }]);
    expect(byId(checks, "stock").excluded).toEqual([]);
  });

  it("aponta cada ação e cada FII acima de 5%, do maior para o menor", () => {
    const checks = portfolio([
      ["PETR4", "stock", 150],
      ["VALE3", "stock", 120],
      ["ITUB4", "stock", 50],
      ["MXRF11", "fii", 50],
      ["IVVB11", "etf", 630],
    ]);
    const stock = byId(checks, "single-stock");
    expect(stock.isOk).toBe(false);
    expect(stock.offenders.map((item) => item.ticker)).toEqual(["PETR4", "VALE3"]);
    expect(byId(checks, "single-fii").isOk).toBe(true);
    expect(byId(checks, "single-fii").share).toBeCloseTo(0.05);
  });

  it("o teto por ativo não vale para ETF nem Tesouro", () => {
    const checks = portfolio([
      ["IVVB11", "etf", 500],
      ["Selic 2029", "treasury", 500],
    ]);
    expect(byId(checks, "single-stock").isOk).toBe(true);
    expect(byId(checks, "single-fii").isOk).toBe(true);
  });

  it("todas as criptos somadas não passam de 2%", () => {
    const over = portfolio([
      ["BTC", "crypto", 12],
      ["ETH", "crypto", 12],
      ["IVVB11", "etf", 976],
    ]);
    expect(byId(over, "crypto").share).toBeCloseTo(0.024);
    expect(byId(over, "crypto").isOk).toBe(false);
    const within = portfolio([
      ["BTC", "crypto", 20],
      ["IVVB11", "etf", 980],
    ]);
    expect(byId(within, "crypto").isOk).toBe(true);
    expect(byId(portfolio([["IVVB11", "etf", 100]]), "crypto").share).toBe(0);
  });
});

describe("prévia de uma operação", () => {
  const trxf11 = [buy("2026-11-29", 4, 95.38)];
  const sell = (date: string, quantity: number, price: number) => ({ type: "sell" as const, date, quantity, price });

  it("refaz o preço médio e o resultado de uma compra, com o preço atual de hoje", () => {
    const preview = previewOperation(trxf11, { type: "buy", date: "2026-12-09", quantity: 4, price: 50.76 }, 50.76);

    expect(preview.total).toBe(203.04);
    expect(preview.quantityAfter).toBe(8);
    expect(preview.averageBefore).toBeCloseTo(95.38, 2);
    expect(preview.averageAfter).toBeCloseTo(73.07, 2);
    expect(preview.investedAfter).toBe(584.56);
    // Comprar ao preço atual não muda o ganho em reais, só o quanto ele pesa no investido.
    expect(preview.gainBefore).toBe(-178.48);
    expect(preview.gainAfter).toBe(-178.48);
    expect(preview.gainShareBefore).toBeCloseTo(-0.4678, 3);
    expect(preview.gainShareAfter).toBeCloseTo(-0.3053, 3);
    expect(preview.realized).toBe(0);
    expect(preview.isValid).toBe(true);
  });

  it("numa venda, o preço médio fica e o resultado sai contra ele", () => {
    const preview = previewOperation(trxf11, sell("2026-12-09", 2, 100), 50.76);

    expect(preview.quantityAfter).toBe(2);
    expect(preview.averageAfter).toBeCloseTo(95.38, 2);
    expect(preview.realized).toBe(9.24);
    expect(preview.isValid).toBe(true);
  });

  it("avisa quando a venda passa do que se tinha na data", () => {
    expect(previewOperation(trxf11, sell("2026-12-09", 5, 50), 50.76).isValid).toBe(false);
    // Vender antes de ter comprado também não vale.
    expect(previewOperation(trxf11, sell("2026-11-01", 1, 50), 50.76).isValid).toBe(false);
  });

  it("sem posição, a compra é o preço médio e não há resultado", () => {
    const preview = previewOperation([], { type: "buy", date: "2026-12-09", quantity: 10, price: 36.5 }, 36.5);

    expect(preview.quantityBefore).toBe(0);
    expect(preview.averageBefore).toBe(0);
    expect(preview.averageAfter).toBe(36.5);
    expect(preview.gainShareAfter).toBe(0);
  });
});

describe("prévia do patrimônio", () => {
  it("soma a compra ao patrimônio e à classe", () => {
    const preview = previewWealth(943.49, 5446.22, 365);

    expect(preview.netWorthAfter).toBe(5811.22);
    expect(preview.classShareBefore).toBeCloseTo(0.1732, 3);
    expect(preview.classShareAfter).toBeCloseTo(0.2251, 3);
  });

  it("a primeira compra da carteira pesa 100%", () => {
    const preview = previewWealth(0, 0, 365);

    expect(preview.classShareBefore).toBe(0);
    expect(preview.classShareAfter).toBe(1);
  });
});

describe("o que a brapi informa de um ativo no mês", () => {
  const mxrf11 = asset("MXRF11", "fii", [buy("2026-10-02", 30, 10)]);
  const event = (recordDate: string | null, paymentDate: string | null, rate = 0.095) => ({
    symbol: "MXRF11",
    label: "RENDIMENTO",
    rate,
    recordDate,
    paymentDate,
  });

  it("multiplica o valor por unidade pela quantidade da data-com", () => {
    const fetched = getFetchedDividend(mxrf11, [event("2026-11-28", "2026-12-12")], "2026-12");

    expect(fetched?.amount).toBe(2.85);
    expect(fetched?.parts).toEqual([{ quantity: 30, rate: 0.095 }]);
  });

  it("ignora outro mês, outro código e quem ainda não tinha o ativo na data-com", () => {
    expect(getFetchedDividend(mxrf11, [event("2026-11-28", "2027-01-12")], "2026-12")).toBeNull();
    expect(getFetchedDividend(mxrf11, [event("2026-09-28", "2026-12-12")], "2026-12")).toBeNull();
    expect(getFetchedDividend(mxrf11, [{ ...event("2026-11-28", "2026-12-12"), symbol: "GARE11" }], "2026-12")).toBeNull();
  });

  it("conta o valor da brapi mesmo quando há um anotado à mão", () => {
    const typed = { ...mxrf11, manualDividends: { "2026-12": 9 } };

    expect(getFetchedDividend(typed, [event("2026-11-28", "2026-12-12")], "2026-12")?.amount).toBe(2.85);
  });

  it("ativos sem cotação da brapi não têm o que informar", () => {
    const bond = asset("Tesouro IPCA+ 2035", "treasury", [buy("2026-10-02", 1, 1000)]);

    expect(getFetchedDividend(bond, [{ ...event("2026-11-28", "2026-12-12"), symbol: bond.ticker }], "2026-12")).toBeNull();
  });
});
