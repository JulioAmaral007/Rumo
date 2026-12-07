import type { CSSProperties } from "react";

/**
 * A "prancha" das páginas: uma grade de áreas nomeadas com uma disposição de cards por tamanho de tela. Cada card
 * recebe `[grid-area:nome]` e a página só diz quais cards existem; o desenho de cada tamanho está nas matrizes abaixo
 * de cada página, escrito como linhas de `nome:colunas`.
 */

/** Os tamanhos de tela, do menor ao maior (os cortes estão em `BOARD_CLASS` e em `--breakpoint-ultra`). */
export const BOARD_TIERS = ["phone", "tablet", "laptop", "wide", "ultra"] as const;
export type BoardTier = (typeof BOARD_TIERS)[number];

/** Cada tamanho é uma lista de linhas, como `"cal:5 acc:7"`. Sem `:n`, o card ocupa uma coluna. */
export type BoardLayouts = Record<BoardTier, readonly string[]>;

export type BoardStyle = CSSProperties & Record<`--board-${BoardTier}`, string>;

/**
 * Celular: 1 coluna. Tablet: 2. Notebook, tela larga e ultrawide: 12 (a matriz de cada um decide as larguras).
 * O `gap` cresce com a tela. Os cortes: sm 640, lg 1024, 2xl 1536 e ultra 2200 (`globals.css`).
 */
export const BOARD_CLASS =
  "grid grid-cols-1 gap-3 [grid-template-areas:var(--board-phone)] " +
  "sm:grid-cols-2 sm:gap-5 sm:[grid-template-areas:var(--board-tablet)] " +
  "lg:grid-cols-12 lg:[grid-template-areas:var(--board-laptop)] " +
  "2xl:gap-6 2xl:[grid-template-areas:var(--board-wide)] " +
  "ultra:gap-7 ultra:[grid-template-areas:var(--board-ultra)]";

/**
 * O corpo de uma página com cards de alturas muito diferentes (`/investments`): em vez de linhas, colunas que o
 * navegador equilibra sozinho. Cada card tem a altura do próprio conteúdo e fica logo abaixo do anterior, sem vão
 * dentro nem entre os cards. A área ocupa a largura toda e o número de colunas acompanha os mesmos cortes da grade.
 */
export const MASONRY_CLASS =
  "min-w-0 columns-1 gap-3 sm:columns-2 sm:gap-5 2xl:columns-3 2xl:gap-6 ultra:columns-4 ultra:gap-7 " +
  "[&>*]:mb-3 [&>*]:break-inside-avoid sm:[&>*]:mb-5 2xl:[&>*]:mb-6 ultra:[&>*]:mb-7";

/** Igual, com 3 colunas também na ultrawide: o corpo fica ao lado do resumo, que ocupa a coluna da esquerda. */
export const MASONRY_BESIDE_CLASS =
  "min-w-0 columns-1 gap-3 sm:columns-2 sm:gap-5 2xl:columns-3 2xl:gap-6 ultra:gap-7 " +
  "[&>*]:mb-3 [&>*]:break-inside-avoid sm:[&>*]:mb-5 2xl:[&>*]:mb-6 ultra:[&>*]:mb-7";

type Grid = string[][];

function parseRow(row: string): string[] {
  return row
    .trim()
    .split(/\s+/)
    .flatMap((cell) => {
      const [name, span = "1"] = cell.split(":");
      return Array.from({ length: Number(span) }, () => name);
    });
}

/** Esquerda, direita, abaixo, acima: `[linha, coluna]`. */
const STEPS = [
  [0, -1],
  [0, 1],
  [1, 0],
  [-1, 0],
] as const;

/** A ordem em que um card que falta é coberto: primeiro por quem está ao lado, ou primeiro por quem está embaixo. */
const FILL_ORDERS: readonly (readonly number[])[] = [
  [0, 1, 2, 3],
  [2, 3, 0, 1],
  [1, 0, 2, 3],
  [3, 2, 0, 1],
];

/** O nome da primeira célula presente andando numa direção a partir de (row, col), ou `null`. */
function findPresent(grid: Grid, present: ReadonlySet<string>, row: number, col: number, step: number): string | null {
  const [dRow, dCol] = STEPS[step];
  let nextRow = row + dRow;
  let nextCol = col + dCol;
  while (nextRow >= 0 && nextRow < grid.length && nextCol >= 0 && nextCol < grid[nextRow].length) {
    const name = grid[nextRow][nextCol];
    if (present.has(name)) return name;
    nextRow += dRow;
    nextCol += dCol;
  }
  return null;
}

/** `grid-template-areas` só aceita áreas retangulares: cada nome tem que preencher a própria caixa. */
function isRectangular(grid: Grid): boolean {
  const boxes = new Map<string, { top: number; bottom: number; left: number; right: number; cells: number }>();
  grid.forEach((cells, row) => {
    cells.forEach((name, col) => {
      const box = boxes.get(name);
      if (!box) {
        boxes.set(name, { top: row, bottom: row, left: col, right: col, cells: 1 });
        return;
      }
      box.top = Math.min(box.top, row);
      box.bottom = Math.max(box.bottom, row);
      box.left = Math.min(box.left, col);
      box.right = Math.max(box.right, col);
      box.cells += 1;
    });
  });
  return [...boxes.values()].every((box) => (box.bottom - box.top + 1) * (box.right - box.left + 1) === box.cells);
}

/**
 * Tira da matriz os cards que não existem: a linha que só tinha eles some; os outros espaços passam para um vizinho
 * (quem está ao lado ou embaixo, o que resultar em retângulos). `null` se nenhum jeito deu certo.
 */
function resolveGrid(grid: Grid, present: ReadonlySet<string>): Grid | null {
  const rows = grid.filter((cells) => cells.some((name) => present.has(name)));
  for (const order of FILL_ORDERS) {
    const filled = rows.map((cells, row) =>
      cells.map((name, col) => {
        if (present.has(name)) return name;
        for (const step of order) {
          const found = findPresent(rows, present, row, col, step);
          if (found) return found;
        }
        return name;
      })
    );
    if (filled.every((cells) => cells.every((name) => present.has(name))) && isRectangular(filled)) return filled;
  }
  return null;
}

/** Se a matriz não se desfaz sem um card, os cards que existem ficam um embaixo do outro, na ordem em que aparecem. */
function stacked(grid: Grid, present: ReadonlySet<string>): Grid {
  const columns = grid[0]?.length ?? 1;
  const names = [...new Set(grid.flat())].filter((name) => present.has(name));
  return names.map((name) => Array.from({ length: columns }, () => name));
}

function toTemplate(grid: Grid): string {
  return grid.map((cells) => `"${cells.join(" ")}"`).join(" ");
}

/** As variáveis CSS com a disposição de cada tamanho de tela, para o `style` da grade (use junto com `BOARD_CLASS`). */
export function getBoardStyle(layouts: BoardLayouts, present: ReadonlySet<string>): BoardStyle {
  const templateOf = (tier: BoardTier): string => {
    const grid = layouts[tier].map(parseRow);
    return toTemplate(resolveGrid(grid, present) ?? stacked(grid, present));
  };
  return {
    "--board-phone": templateOf("phone"),
    "--board-tablet": templateOf("tablet"),
    "--board-laptop": templateOf("laptop"),
    "--board-wide": templateOf("wide"),
    "--board-ultra": templateOf("ultra"),
  };
}
