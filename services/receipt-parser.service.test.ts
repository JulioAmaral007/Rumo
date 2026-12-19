import { describe, expect, it } from "vitest";

import {
  decodeReceiptBytes,
  followRedirect,
  isVerificationPage,
  parseBrazilianNumber,
  parseReceiptHtml,
  parseReceiptUrl,
} from "./receipt-parser.service";

const row = (index: number, name: string, code: string, quantity: string, unit: string, unitPrice: string, total: string) =>
  `<tr id="Item + ${index}"><td valign="top"><span class="txtTit">${name}</span><span class="RCod"> (Código: ${code} )</span><br>` +
  `<span class="Rqtd"><strong>Qtde.:</strong>${quantity}</span><span class="RUN"><strong>UN: </strong>${unit}</span>` +
  `<span class="RvlUnit"><strong>Vl. Unit.:</strong>\n\t\t\u00a0\n\t\t${unitPrice}</span></td>` +
  `<td align="right" valign="top" class="txtTit noWrap">Vl. Total<br><span class="valor">${total}</span></td></tr>`;

/** Uma nota inventada, no formato da página da Fazenda de SC. */
function page(rows: string, overrides: { total?: string; key?: string } = {}) {
  return `<div id="u20" class="txtTopo">MERCADO &amp; CIA LTDA</div><div class="text">CNPJ: 12.345.678/0001-90</div>
<table id="tabResult">${rows}</table>
<div id="totalNota"><div id="linhaTotal"><label>Qtd. total de itens:</label><span class="totalNumb">3</span></div>
<div id="linhaTotal" class="linhaShade"><label>Valor a pagar R$:</label><span class="totalNumb txtMax">${overrides.total ?? "1.034,50"}</span></div></div>
<li><strong>EMISSÃO NORMAL</strong><br><strong>Número: </strong>1<strong> Série: </strong>3<strong> Emissão: </strong>05/12/2026 14:20:23 - Via Consumidor</li>
<span class="chave">${overrides.key ?? "4226 1212 3456 7800 0190 6500 3000 0000 0110 0000 0001"}</span>`;
}

const ROWS =
  row(1, "ARROZ TIPO 1 5KG", "1001", "2", "UN", "24,90", "49,80") +
  row(2, "FILE DE FRANGO", "2002", "0,512", "KG", "18,99", "9,72") +
  row(3, "TV 50&quot;", "3003", "1", "UN", "975,00", "975,00");

describe("endereço da nota", () => {
  const valid = "https://sat.sef.sc.gov.br/tax.NET/Sat.DFe.NFCe.Web/Consultas/NFCe_Detalhes.aspx?rq=abc%2B";

  const key = "42261212345678000190650030000000011000000001";
  const qr = `https://sat.sef.sc.gov.br/nfce/consulta?p=${key}|2|1|1|ABCDEF0123`;

  it("aceita a página dos itens da Fazenda de SC", () => {
    const link = parseReceiptUrl(` ${valid} `);
    expect(link?.kind).toBe("details");
    expect(link?.url.hostname).toBe("sat.sef.sc.gov.br");
  });

  it("aceita o QR code do cupom e tira a chave dele, com a barra escrita ou codificada", () => {
    expect(parseReceiptUrl(qr)).toMatchObject({ kind: "qr", accessKey: key });
    expect(parseReceiptUrl(qr.replaceAll("|", "%7C"))).toMatchObject({ kind: "qr", accessKey: key });
  });

  it("recusa o QR code sem uma chave de 44 dígitos", () => {
    expect(parseReceiptUrl("https://sat.sef.sc.gov.br/nfce/consulta?p=1234|2|1|1|AB")).toBeNull();
    expect(parseReceiptUrl("https://sat.sef.sc.gov.br/nfce/consulta")).toBeNull();
  });

  it.each([
    ["outro site", "https://exemplo.com/tax.NET/Sat.DFe.NFCe.Web/Consultas/NFCe_Detalhes.aspx?rq=abc"],
    ["sem https", "http://sat.sef.sc.gov.br/tax.NET/Sat.DFe.NFCe.Web/Consultas/NFCe_Detalhes.aspx?rq=abc"],
    ["outra página do site", "https://sat.sef.sc.gov.br/outra/pagina.aspx?rq=abc"],
    ["sem o parâmetro", "https://sat.sef.sc.gov.br/tax.NET/Sat.DFe.NFCe.Web/Consultas/NFCe_Detalhes.aspx"],
    ["endereço que engana o domínio", "https://sat.sef.sc.gov.br@exemplo.com/tax.NET/Sat.DFe.NFCe.Web/Consultas/NFCe_Detalhes.aspx?rq=a"],
    ["domínio parecido", "https://sat.sef.sc.gov.br.exemplo.com/tax.NET/Sat.DFe.NFCe.Web/Consultas/NFCe_Detalhes.aspx?rq=a"],
    ["texto qualquer", "não é um link"],
  ])("recusa %s", (_name, input) => {
    expect(parseReceiptUrl(input)).toBeNull();
  });
});

describe("redirecionamentos do site", () => {
  const from = new URL("https://sat.sef.sc.gov.br/nfce/consulta?p=1");

  it("segue os que ficam na Fazenda, inclusive os relativos", () => {
    expect(followRedirect("/tax.net/Sat.Dfe.NFCe.Web/Consultas/ConsultaPublicaNFCe.aspx?p=1", from)?.href).toBe(
      "https://sat.sef.sc.gov.br/tax.net/Sat.Dfe.NFCe.Web/Consultas/ConsultaPublicaNFCe.aspx?p=1"
    );
  });

  it.each([
    ["sem destino", null],
    ["outro site", "https://exemplo.com/nota"],
    ["sem https", "http://sat.sef.sc.gov.br/nota"],
    ["domínio parecido", "https://sat.sef.sc.gov.br.exemplo.com/nota"],
    ["com usuário no endereço", "https://sat.sef.sc.gov.br@exemplo.com/nota"],
  ])("não segue %s", (_name, location) => {
    expect(followRedirect(location, from)).toBeNull();
  });

  it("reconhece a verificação de segurança pelo endereço ou pela página", () => {
    expect(isVerificationPage(new URL("https://sat.sef.sc.gov.br/tax.NET/SecurityVerify.aspx?rq=x"))).toBe(true);
    expect(isVerificationPage(from, '<div class="CaptchaField"><script src="turnstile"></script></div>')).toBe(true);
    expect(isVerificationPage(from, page(ROWS))).toBe(false);
  });
});

describe("leitura da nota", () => {
  it("lê o mercado, a data, o total e cada item", () => {
    const receipt = parseReceiptHtml(page(ROWS));
    expect(receipt).toMatchObject({
      storeName: "MERCADO & CIA LTDA",
      storeCnpj: "12.345.678/0001-90",
      date: "2026-12-05",
      total: 1034.5,
      accessKey: "42261212345678000190650030000000011000000001",
    });
    expect(receipt?.items).toEqual([
      { code: "1001", name: "ARROZ TIPO 1 5KG", quantity: 2, unit: "UN", unitPrice: 24.9, total: 49.8 },
      { code: "2002", name: "FILE DE FRANGO", quantity: 0.512, unit: "KG", unitPrice: 18.99, total: 9.72 },
      { code: "3003", name: 'TV 50"', quantity: 1, unit: "UN", unitPrice: 975, total: 975 },
    ]);
  });

  it("recusa a nota inteira se um item não puder ser lido", () => {
    const broken = ROWS + `<tr id="Item + 4"><td><span class="txtTit">SEM VALORES</span></td></tr>`;
    expect(parseReceiptHtml(page(broken))).toBeNull();
  });

  it("recusa página sem itens, sem chave válida ou sem total", () => {
    expect(parseReceiptHtml(page(""))).toBeNull();
    expect(parseReceiptHtml(page(ROWS, { key: "1234" }))).toBeNull();
    expect(parseReceiptHtml(page(ROWS, { total: "" }))).toBeNull();
    expect(parseReceiptHtml("<html>Nota não encontrada</html>")).toBeNull();
  });
});

describe("textos do site", () => {
  it("lê números no formato brasileiro", () => {
    expect(parseBrazilianNumber("1.234,56")).toBe(1234.56);
    expect(parseBrazilianNumber(" \u00a03,58 ")).toBe(3.58);
    expect(parseBrazilianNumber("0,512")).toBe(0.512);
    expect(parseBrazilianNumber("abc")).toBeNull();
    expect(parseBrazilianNumber("")).toBeNull();
  });

  it("cai para Windows-1252 quando o texto não é UTF-8", () => {
    const bytes = Uint8Array.from([0x43, 0xf3, 0x64, 0x69, 0x67, 0x6f]); // "Código" em Windows-1252
    expect(decodeReceiptBytes(bytes.buffer)).toBe("Código");
  });
});
