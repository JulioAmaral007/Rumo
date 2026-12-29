import { describe, expect, it } from "vitest";

import type { RawCashDividend } from "@/schemas/b3.schema";
import { mergeDividends, toDividendEvents } from "@/services/exchange-dividends.service";
import type { DividendEvent } from "@/types/market";

const raw = (isinCode: string, rate: string, rest: Partial<RawCashDividend> = {}): RawCashDividend => ({
  isinCode,
  label: "DIVIDENDO",
  rate,
  lastDatePrior: "16/11/2026",
  paymentDate: "27/01/2027",
  ...rest,
});

const event = (paymentDate: string | null, rest: Partial<DividendEvent> = {}): DividendEvent => ({
  symbol: "CMIG4",
  label: "JCP",
  rate: 0.1,
  recordDate: "2026-06-23",
  paymentDate,
  ...rest,
});

describe("proventos da B3", () => {
  const taesa = [raw("BRTAEEACNOR9", "0,35203605232"), raw("BRTAEEACNPR6", "0,36"), raw("BRTAEECDAM10", "1,05610815696")];
  const ratesOf = (symbol: string) => toDividendEvents(symbol, "stock", taesa).map((item) => item.rate);

  it("cada ticker fica com o valor do seu papel: ON, PN ou unit", () => {
    expect(ratesOf("TAEE3")).toEqual([0.35203605232]);
    expect(ratesOf("TAEE4")).toEqual([0.36]);
    expect(ratesOf("TAEE11")).toEqual([1.05610815696]);
    expect(toDividendEvents("BPAC11", "stock", [raw("BRBPACUNT006", "0,77")])).toHaveLength(1);
  });

  it("ignora classes que o ticker não é, e um fim de ticker desconhecido", () => {
    expect(toDividendEvents("BBAS3", "stock", [raw("BRBBASA04OR8", "0,1")])).toEqual([]);
    expect(ratesOf("TAEE34")).toEqual([]);
  });

  it("no fundo, só a cota: o recibo de subscrição paga outro valor", () => {
    const fund = [raw("BRMXRFCTF008", "0,09500000000", { label: "RENDIMENTO" }), raw("BRMXRFR27M13", "0,06")];
    expect(toDividendEvents("MXRF11", "fii", fund)).toEqual([
      { symbol: "MXRF11", label: "RENDIMENTO", rate: 0.095, recordDate: "2026-11-16", paymentDate: "2027-01-27" },
    ]);
  });

  it("traduz o JCP, tira a data postiça e deixa de fora o que devolve capital", () => {
    const events = toDividendEvents("VIVT3", "stock", [
      raw("BRVIVTACNOR0", "0,2", { label: "JRS CAP PROPRIO", paymentDate: "31/12/9999" }),
      raw("BRVIVTACNOR0", "1,2", { label: "REST CAP DIN" }),
      raw("BRVIVTACNOR0", "0,00000000000"),
    ]);
    expect(events).toEqual([{ symbol: "VIVT3", label: "JCP", rate: 0.2, recordDate: "2026-11-16", paymentDate: null }]);
  });
});

describe("virada do ano", () => {
  it("guarda os pagamentos de anos anteriores, que a B3 deixa de listar", () => {
    const paid = event("2026-12-30");
    const next = event("2027-06-30");
    expect(mergeDividends([next], [paid, next], "2027-01-02")).toEqual([next, paid]);
  });

  it("no ano corrente vale só o que a B3 diz agora: um pagamento adiado não conta duas vezes", () => {
    const moved = event("2027-02-10");
    expect(mergeDividends([moved], [event("2027-01-20"), event(null)], "2027-01-25")).toEqual([moved]);
  });

  it("não repete um pagamento antigo que ainda vem na resposta", () => {
    const paid = event("2026-12-30");
    expect(mergeDividends([paid], [paid], "2027-01-02")).toEqual([paid]);
  });
});
