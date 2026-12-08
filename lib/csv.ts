/**
 * CSV que o Excel e o Google Planilhas em pt-BR abrem direto: separado por ponto e vírgula, vírgula decimal e com o BOM,
 * sem o qual o Excel troca os acentos.
 */

/** `null` vira célula vazia. */
export type CsvCell = string | number | null;

const numberFormat = new Intl.NumberFormat("pt-BR", { useGrouping: false, maximumFractionDigits: 6 });

/** Um texto que começa assim seria lido como fórmula pela planilha. */
const FORMULA_START = /^[=+\-@\t\r]/;

function formatCell(cell: CsvCell): string {
  if (cell === null) return "";
  if (typeof cell === "number") return numberFormat.format(cell);
  const text = FORMULA_START.test(cell) ? `'${cell}` : cell;
  return /[;"\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function toCsv(rows: CsvCell[][]): string {
  return `﻿${rows.map((row) => row.map(formatCell).join(";")).join("\r\n")}`;
}
