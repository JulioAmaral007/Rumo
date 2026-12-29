import { describe, expect, it } from "vitest";

import { findBond, parseLatestBonds, toBonds } from "@/services/treasury.service";

const HEADER =
  "Tipo Titulo;Data Vencimento;Data Base;Taxa Compra Manha;Taxa Venda Manha;PU Compra Manha;PU Venda Manha;PU Base Manha";

const FILE = [
  HEADER,
  "Tesouro Selic;01/03/2029;23/12/2026;0,06;0,07;20569,72;20544,17;20544,17",
  "Tesouro IPCA+;15/05/2035;23/12/2026;7,37;7,49;2658,60;2629,19;2629,19",
  "Tesouro IPCA+ com Juros Semestrais;15/05/2035;23/12/2026;7,33;7,45;4468,24;4427,57;4427,57",
  "Tesouro Prefixado;01/01/2031;23/12/2026;13,69;13,81;599,78;596,65;596,65",
  "Tesouro Prefixado com Juros Semestrais;01/01/2031;23/12/2026;13,65;13,77;945,48;941,35;941,35",
  "Tesouro Renda+ Aposentadoria Extra;15/12/2049;23/12/2026;7,24;7,36;2107,00;2078,20;2078,20",
  "Tesouro Educa+;15/12/2030;23/12/2026;6,79;6,91;3382,35;3369,10;3369,10",
  "Tesouro Prefixado;01/01/2032;23/12/2026;0,00;0,00;0,00;0,00;0,00",
  "Tesouro Selic;01/03/2029;22/12/2026;0,06;0,07;20559,00;20533,00;20533,00",
  "Tesouro IPCA+;15/05/2035;22/12/2026;7,37;7,49;26",
].join("\n");

const bonds = parseLatestBonds(FILE);
const priceOf = (name: string) => findBond(name, bonds)?.price ?? null;

describe("arquivo do Tesouro", () => {
  it("fica só com o dia mais novo, pelo preço de venda, sem os zerados", () => {
    expect(bonds).toHaveLength(7);
    expect(bonds[0]).toEqual({ name: "Tesouro Selic", maturity: "2029-03-01", date: "2026-12-23", price: 20544.17 });
  });

  it("descarta a última linha, que o corte pode ter deixado pela metade", () => {
    const cut = `${HEADER}\nTesouro Selic;01/03/2029;23/12/2026;0,06;0,07;20569,72;20544,17;20544,17\nTesouro Selic;01/03/2031;23/12/2026;0,11;0,12;20503,43;204`;
    expect(parseLatestBonds(cut)).toHaveLength(1);
  });

  it("recusa um arquivo com outro cabeçalho", () => {
    expect(() => parseLatestBonds("<html>\n<body>\n")).toThrow();
  });
});

describe("lista do site do Tesouro Direto", () => {
  const row = (treasuryBondName: string, maturityDate: string, unitaryRedemptionValue: number | null) => ({
    treasuryBondName,
    maturityDate,
    unitaryRedemptionValue,
    lastMarketPricingDate: "2026-12-28T18:00:03.967",
  });

  it("dá os mesmos títulos do arquivo, com o ano fora do nome, e pula o que vem sem preço", () => {
    const listed = toBonds([
      row("Tesouro Renda+ Aposentadoria Extra 2030", "2049-12-15T00:00", 2084.6),
      row("Tesouro Reserva 2036", "2036-01-01T00:00", 11.386742),
      row("Tesouro Selic 2029", "2029-03-01T00:00", null),
    ]);
    expect(listed[0]).toEqual({
      name: "Tesouro Renda+ Aposentadoria Extra",
      maturity: "2049-12-15",
      date: "2026-12-28",
      price: 2084.6,
    });
    expect(listed).toHaveLength(2);
    expect(findBond("Tesouro Renda+ 2030", listed)?.price).toBe(2084.6);
    expect(findBond("Tesouro Reserva 2036", listed)?.price).toBe(11.386742);
  });
});

describe("título pelo nome digitado", () => {
  it("acha pelo tipo e pelo ano, sem ligar para acento, caixa ou espaço", () => {
    expect(priceOf("Tesouro Selic 2029")).toBe(20544.17);
    expect(priceOf("selic2029")).toBe(20544.17);
    expect(priceOf("Tesouro IPCA + 2035")).toBe(2629.19);
    expect(priceOf("TESOURO PRÉ-FIXADO 2031")).toBe(596.65);
  });

  it("separa a versão com juros semestrais", () => {
    expect(priceOf("Tesouro IPCA+ com Juros Semestrais 2035")).toBe(4427.57);
    expect(priceOf("Tesouro Prefixado 2031 (juros semestrais)")).toBe(941.35);
    expect(priceOf("Tesouro IPCA+ 2035 sem juros semestrais")).toBe(2629.19);
  });

  it("no Renda+ e no Educa+, o ano do nome é o do começo da renda", () => {
    expect(priceOf("Tesouro Renda+ Aposentadoria Extra 2030")).toBe(2078.2);
    expect(priceOf("Tesouro Educa+ 2026")).toBe(3369.1);
    // O ano do vencimento não é o do nome: sem certeza, sem preço.
    expect(priceOf("Tesouro Renda+ 2049")).toBeNull();
  });

  it("aceita o vencimento por extenso", () => {
    expect(priceOf("IPCA+ 15/05/2035")).toBe(2629.19);
    expect(priceOf("Renda+ 15/12/2049")).toBe(2078.2);
    expect(priceOf("IPCA+ 15/08/2035")).toBeNull();
  });

  it("não adivinha: sem ano, com dois anos, vencido ou de outro tipo", () => {
    for (const name of ["Tesouro Selic", "Selic 2029 ou 2031", "Tesouro Selic 2025", "CDB 2029"]) {
      expect(priceOf(name)).toBeNull();
    }
  });
});
