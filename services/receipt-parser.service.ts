/**
 * Lê a NFC-e do site da Fazenda de Santa Catarina (a página que o QR code do cupom abre). Funções puras: quem busca a
 * página é a rota `app/api/receipts`, que é a única a falar com o site.
 */
import { round2 } from "@/lib/utils";
import { ACCESS_KEY_PATTERN, type ParsedReceipt } from "@/schemas/house.schema";
import type { ReceiptItem } from "@/types/house";

/** O único site que o servidor aceita buscar: sem isso a rota viraria um proxy aberto para qualquer endereço. */
const NFCE_HOST = "sat.sef.sc.gov.br";
/** A página com os itens (o endereço que o navegador mostra depois de abrir a nota). */
const DETAILS_PATH = "/tax.net/sat.dfe.nfce.web/consultas/nfce_detalhes.aspx";
/** O que o QR code impresso no cupom carrega: `?p=<chave>|<versão>|...`. O site redireciona daí para a nota. */
const QR_PATH = "/nfce/consulta";
/**
 * A verificação de segurança (captcha) que o site põe no caminho do QR code. Só uma pessoa no navegador passa por ela:
 * o servidor não tenta, e pede para abrir a nota no navegador e colar o endereço da página dos itens.
 */
const VERIFICATION_PATH = "/tax.net/securityverify.aspx";

export type ReceiptLink =
  /** O endereço da página dos itens: dá para ler direto. */
  | { kind: "details"; url: URL }
  /** O QR code do cupom: a chave já vem nele, mas a nota pode passar pela verificação do site. */
  | { kind: "qr"; url: URL; accessKey: string };

function isFazendaUrl(url: URL): boolean {
  return url.protocol === "https:" && url.hostname === NFCE_HOST && !url.username && !url.password;
}

/** O endereço lido no QR code ou colado, ou `null` se não for de uma nota da Fazenda de SC. */
export function parseReceiptUrl(input: string): ReceiptLink | null {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return null;
  }
  if (!isFazendaUrl(url)) return null;

  const path = url.pathname.toLowerCase().replace(/\/$/, "");
  if (path === DETAILS_PATH && url.searchParams.has("rq")) return { kind: "details", url };
  if (path === QR_PATH) {
    const accessKey = url.searchParams.get("p")?.split("|")[0] ?? "";
    if (ACCESS_KEY_PATTERN.test(accessKey)) return { kind: "qr", url, accessKey };
  }
  return null;
}

/**
 * Para onde um redirecionamento do site leva, ou `null` se sair da Fazenda de SC (o servidor não segue: não pode
 * virar proxy).
 */
export function followRedirect(location: string | null, from: URL): URL | null {
  if (!location) return null;
  try {
    const next = new URL(location, from);
    return isFazendaUrl(next) ? next : null;
  } catch {
    return null;
  }
}

/** A página de verificação (captcha) do site, pelo endereço ou pelo conteúdo. */
export function isVerificationPage(url: URL, html = ""): boolean {
  return url.pathname.toLowerCase() === VERIFICATION_PATH || /CaptchaField|turnstile/i.test(html);
}

/** A página vem em UTF-8 ou, em alguns trechos, em Windows-1252: tenta a primeira e cai para a segunda. */
export function decodeReceiptBytes(bytes: ArrayBuffer): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

function decodeEntities(text: string): string {
  return text.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, code: string) => {
    if (code.startsWith("#")) {
      const point = code[1]?.toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(point) ? String.fromCodePoint(point) : match;
    }
    return ENTITIES[code.toLowerCase()] ?? match;
  });
}

const cleanText = (html: string) => decodeEntities(html.replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();

/** "1.234,56" → 1234.56; `null` se não for um número. */
export function parseBrazilianNumber(text: string): number | null {
  const normalized = text.replace(/[\s\u00a0]/g, "").replace(/\./g, "").replace(",", ".");
  if (!/^\d+(\.\d+)?$/.test(normalized)) return null;
  return Number(normalized);
}

const first = (html: string, pattern: RegExp) => pattern.exec(html)?.[1];

function parseItem(rowHtml: string): ReceiptItem | null {
  const name = first(rowHtml, /<span[^>]*class="txtTit"[^>]*>([\s\S]*?)<\/span>/);
  const quantity = parseBrazilianNumber(first(rowHtml, /class="Rqtd"[^>]*>\s*<strong>[^<]*<\/strong>\s*([^<]*)/) ?? "");
  const unitPrice = parseBrazilianNumber(first(rowHtml, /class="RvlUnit"[^>]*>\s*<strong>[^<]*<\/strong>\s*([^<]*)/) ?? "");
  const total = parseBrazilianNumber(first(rowHtml, /class="valor"[^>]*>([^<]*)/) ?? "");
  if (!name || quantity === null || unitPrice === null || total === null || quantity <= 0) return null;

  return {
    code: cleanText(first(rowHtml, /C.digo:\s*([^)<]*)/) ?? ""),
    name: cleanText(name),
    quantity,
    unit: cleanText(first(rowHtml, /class="RUN"[^>]*>\s*<strong>[^<]*<\/strong>\s*([^<]*)/) ?? "UN").toUpperCase() || "UN",
    unitPrice,
    total,
  };
}

/** A data "13/12/2026" da emissão, como "2026-12-13". */
function parseIssueDate(html: string): string | null {
  const match = /Emiss[^:<]{1,3}:\s*<\/strong>\s*(\d{2})\/(\d{2})\/(\d{4})/.exec(html);
  return match ? `${match[3]}-${match[2]}-${match[1]}` : null;
}

/**
 * Os dados da nota, ou `null` quando a página não tem o formato esperado (nota não encontrada, site mudou).
 * Do consumidor, que pode ter CPF na nota, não se guarda nada.
 */
export function parseReceiptHtml(html: string): ParsedReceipt | null {
  const storeName = first(html, /class="txtTopo"[^>]*>([\s\S]*?)<\/div>/);
  const accessKey = (first(html, /class="chave"[^>]*>([\d\s]+)</) ?? "").replace(/\s/g, "");
  const date = parseIssueDate(html);
  const total = parseBrazilianNumber(
    first(html, /Valor a pagar R\$:\s*<\/label>\s*<span[^>]*>([^<]*)/) ?? ""
  );
  const rows = html.match(/<tr\b[^>]*id="Item[\s\S]*?<\/tr>/g) ?? [];
  const items = rows.map(parseItem);

  if (!storeName || !date || !total || !ACCESS_KEY_PATTERN.test(accessKey)) return null;
  // Um item que não deu para ler tornaria o total da nota diferente da soma: melhor recusar a nota inteira.
  if (items.length === 0 || items.some((item) => item === null)) return null;

  return {
    accessKey,
    storeName: cleanText(storeName).slice(0, 80),
    storeCnpj: first(html, /CNPJ:\s*([\d./-]+)/) ?? "",
    date,
    total: round2(total),
    items: items.filter((item): item is ReceiptItem => item !== null),
  };
}
