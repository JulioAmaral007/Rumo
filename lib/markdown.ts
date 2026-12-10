/**
 * Um Markdown pequeno, o bastante para a resposta da IA: títulos, parágrafos, listas, tabelas, citações e linhas.
 * Vira blocos que o React desenha como texto; nada aqui vira HTML, então o que vier na resposta não executa nada.
 * Aguenta texto pela metade (a resposta chega aos pedaços): o que ainda não fechou sai como parágrafo.
 */

export type InlineSpan = { kind: "text" | "strong" | "em" | "code"; text: string };

export type MarkdownBlock =
  | { type: "heading"; level: 1 | 2 | 3 | 4; text: string }
  | { type: "paragraph"; text: string }
  | { type: "list"; ordered: boolean; start: number; items: { text: string; depth: 0 | 1 }[] }
  | { type: "table"; header: string[]; rows: string[][] }
  | { type: "quote"; text: string }
  | { type: "rule" };

const HEADING = /^(#{1,6})\s+(.*?)\s*#*\s*$/;
const RULE = /^\s{0,3}([-*_])(\s*\1){2,}\s*$/;
const BULLET = /^(\s*)[-*+]\s+(.*)$/;
const NUMBERED = /^(\s*)(\d{1,3})[.)]\s+(.*)$/;
const QUOTE = /^\s*>\s?(.*)$/;
const TABLE_ROW = /^\s*\|.*\|\s*$/;
const TABLE_DIVIDER = /^\s*\|?(\s*:?-{2,}:?\s*\|)+\s*:?-*:?\s*\|?\s*$/;
/** `#####` e `######` desenham como `####`: na resposta, mais níveis que isso só fariam ruído. */
const HEADING_LEVELS = [1, 2, 3, 4] as const;
/** A partir de dois espaços (ou um tab), o item está dentro do anterior. */
const NESTED_INDENT = 2;

function splitRow(line: string): string[] {
  return line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((cell) => cell.trim());
}

function readListItem(line: string): { ordered: boolean; number: number; indent: number; text: string } | null {
  const numbered = NUMBERED.exec(line);
  if (numbered) return { ordered: true, number: Number(numbered[2]), indent: numbered[1].replaceAll("\t", "  ").length, text: numbered[3] };
  const bullet = BULLET.exec(line);
  if (bullet) return { ordered: false, number: 1, indent: bullet[1].replaceAll("\t", "  ").length, text: bullet[2] };
  return null;
}

export function parseMarkdown(source: string): MarkdownBlock[] {
  const lines = source.replaceAll("\r\n", "\n").split("\n");
  const blocks: MarkdownBlock[] = [];
  let paragraph: string[] = [];

  const flushParagraph = () => {
    if (paragraph.length > 0) blocks.push({ type: "paragraph", text: paragraph.join(" ") });
    paragraph = [];
  };

  let index = 0;
  while (index < lines.length) {
    const line = lines[index];

    if (line.trim() === "") {
      flushParagraph();
      index++;
      continue;
    }

    const heading = HEADING.exec(line);
    if (heading) {
      flushParagraph();
      blocks.push({ type: "heading", level: HEADING_LEVELS[Math.min(heading[1].length, 4) - 1], text: heading[2] });
      index++;
      continue;
    }

    if (RULE.test(line)) {
      flushParagraph();
      blocks.push({ type: "rule" });
      index++;
      continue;
    }

    // Tabela: a linha do cabeçalho e logo abaixo a dos traços. Sem os traços (ainda chegando), fica como texto.
    if (TABLE_ROW.test(line) && index + 1 < lines.length && TABLE_DIVIDER.test(lines[index + 1])) {
      flushParagraph();
      const header = splitRow(line);
      const rows: string[][] = [];
      index += 2;
      while (index < lines.length && TABLE_ROW.test(lines[index])) {
        const cells = splitRow(lines[index]);
        rows.push(header.map((_, column) => cells[column] ?? ""));
        index++;
      }
      blocks.push({ type: "table", header, rows });
      continue;
    }

    const first = readListItem(line);
    if (first) {
      flushParagraph();
      const items: { text: string; depth: 0 | 1 }[] = [];
      const baseIndent = first.indent;
      while (index < lines.length) {
        const current = lines[index];
        const item = readListItem(current);
        if (item) {
          // Outro tipo de lista no mesmo nível começa outro bloco.
          if (item.indent <= baseIndent && item.ordered !== first.ordered) break;
          items.push({ text: item.text, depth: item.indent - baseIndent >= NESTED_INDENT ? 1 : 0 });
        } else if (current.trim() !== "" && /^\s+/.test(current) && items.length > 0) {
          // Linha recuada sem marcador: continua o item de cima.
          const last = items[items.length - 1];
          last.text = `${last.text} ${current.trim()}`;
        } else {
          break;
        }
        index++;
      }
      blocks.push({ type: "list", ordered: first.ordered, start: first.number, items });
      continue;
    }

    const quote = QUOTE.exec(line);
    if (quote) {
      flushParagraph();
      const quoted: string[] = [];
      while (index < lines.length) {
        const match = QUOTE.exec(lines[index]);
        if (!match) break;
        quoted.push(match[1]);
        index++;
      }
      blocks.push({ type: "quote", text: quoted.join(" ") });
      continue;
    }

    paragraph.push(line.trim());
    index++;
  }
  flushParagraph();
  return blocks;
}

const INLINE = /(\*\*[^*]+\*\*|__[^_]+__|`[^`]+`|\*[^*\s][^*]*\*)/g;

/** Negrito, itálico e código dentro de uma linha. O que não fecha fica como texto. */
export function parseInline(text: string): InlineSpan[] {
  return text
    .split(INLINE)
    .filter((part) => part !== "")
    .map((part): InlineSpan => {
      if ((part.startsWith("**") && part.endsWith("**")) || (part.startsWith("__") && part.endsWith("__"))) {
        return { kind: "strong", text: part.slice(2, -2) };
      }
      if (part.startsWith("`") && part.endsWith("`") && part.length > 1) return { kind: "code", text: part.slice(1, -1) };
      if (part.startsWith("*") && part.endsWith("*") && part.length > 2) return { kind: "em", text: part.slice(1, -1) };
      return { kind: "text", text: part };
    });
}
