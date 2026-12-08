import { describe, expect, it } from "vitest";

import { toCsv } from "@/lib/csv";
import type { Asset } from "@/types/asset";

import { summarizeAssets } from "./asset.service";
import { buildOperationsCsv, buildPositionCsv } from "./investment-export.service";
import { summarizePortfolio } from "./investment.service";

const describeClass = () => "Ações";

const asset: Asset = {
  id: "a",
  assetClass: "stock",
  ticker: "PETR4",
  internationalKind: null,
  operations: [
    { id: "2", date: "2026-11-10", type: "sell", quantity: 4, price: 40 },
    { id: "1", date: "2026-10-05", type: "buy", quantity: 10, price: 30.5 },
  ],
  manualPrice: null,
  manualDividends: {},
};

const lines = (csv: string) => csv.replace("﻿", "").split("\r\n");

describe("toCsv", () => {
  it("usa vírgula decimal, protege o separador e não deixa texto virar fórmula", () => {
    expect(lines(toCsv([[1234.5, -2, null, "a;b", "=1+1"]]))).toEqual(["1234,5;-2;;\"a;b\";'=1+1"]);
  });
});

describe("exportação dos investimentos", () => {
  it("lista as operações da mais antiga à mais nova, com o total", () => {
    expect(lines(buildOperationsCsv([asset], describeClass)).slice(1)).toEqual([
      "05/10/2026;Ações;PETR4;Compra;10;30,5;305",
      "10/11/2026;Ações;PETR4;Venda;4;40;160",
    ]);
  });

  it("deixa o resultado vazio sem preço atual e junta a reserva", () => {
    const reserve = summarizePortfolio(
      { cdiRate: 13.65, cdiPercent: 115, items: [{ id: "r", name: "Caixinha", balances: { "2026-12": 1000 } }] },
      "2026-12"
    );
    const csv = buildPositionCsv(summarizeAssets([asset], new Map()), reserve, describeClass);

    expect(lines(csv).slice(1)).toEqual([
      "Ações;PETR4;6;30,5;30,5;Sem preço atual (preço médio);;183;183;;",
      "Reserva de emergência;Caixinha;;;;Estimado pelo CDI;;;1000;;",
    ]);
  });
});
