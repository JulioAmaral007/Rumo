/** As ruas da casa: uma por categoria do cartão. O comprimento é a meta do mês; o que foi gasto a preenche. */
import type { PurchaseCategory } from "@/types/house";

import { gridPoint, linePath, pathLength, roundCorners, spotAt, type PathSpot, type Point, type Rect } from "./geometry";

/** As esquinas por onde cada rua passa. Todas saem da casa; a de "Outros" (sem meta) é uma travessa da de gasolina. */
const ROUTES: Record<PurchaseCategory, readonly (readonly [u: number, v: number])[]> = {
  market: [[6, 3], [4, 3], [4, 1], [6, 1], [6, -2]],
  fuel: [[6, 3], [6, 5], [10, 5], [10, 3]],
  meat: [[6, 3], [6, 1], [9, 1], [9, -2]],
  installment: [[6, 3], [10, 3], [10, 7]],
  other: [[6, 4], [4, 4], [4, 6]],
};
const CORNER_RADIUS = 24;

export const HOME_POINT: Point = gridPoint(6, 3);

/** O maior valor do mês (meta ou gasto) vira uma rua deste comprimento; as outras seguem na mesma escala. */
const LONGEST = 560;
/** Uma rua nunca é mais curta do que isto, para o marcador não cair em cima da casa. */
const SHORTEST = 104;
/** De quantas em quantas unidades a rua é amostrada, para os nomes desviarem dela. */
const SAMPLE_STEP = 14;

export interface StreetValue {
  category: PurchaseCategory;
  spent: number;
  goal: number | null;
}

export interface StreetShape {
  category: PurchaseCategory;
  path: string;
  /** Até onde vai a rua: a meta ou, sem meta, o que foi gasto. */
  length: number;
  /** Até onde ela está preenchida; passa de `length` quando a meta estourou. */
  filled: number;
  /** O fim da rua, onde fica o marcador. */
  end: Point;
  /** Onde o gasto deveria estar hoje; `null` sem meta, com a fatura fechada e nas parcelas, que entram todas no dia 1. */
  expected: PathSpot | null;
  samples: Point[];
}

/** `elapsedShare`: a parte da fatura que já passou (0 a 1); `null` quando a fatura não está aberta. */
export function layoutStreets(values: readonly StreetValue[], elapsedShare: number | null): StreetShape[] {
  const biggest = Math.max(1, ...values.map(({ spent, goal }) => Math.max(spent, goal ?? 0)));
  const scale = LONGEST / biggest;

  return values.map(({ category, spent, goal }) => {
    const points = roundCorners(
      ROUTES[category].map(([u, v]) => gridPoint(u, v)),
      CORNER_RADIUS
    );
    const available = pathLength(points);
    const length = Math.min(available, Math.max(SHORTEST, (goal ?? spent) * scale));
    const filled = goal ? Math.min(available, (spent / goal) * length) : spent > 0 ? length : 0;
    const drawn = Math.max(length, filled);
    return {
      category,
      path: linePath(points),
      length,
      filled,
      end: spotAt(points, length).point,
      expected: goal && elapsedShare !== null && category !== "installment" ? spotAt(points, length * elapsedShare) : null,
      samples: Array.from({ length: Math.ceil(drawn / SAMPLE_STEP) + 1 }, (_, index) =>
        spotAt(points, Math.min(drawn, index * SAMPLE_STEP)).point
      ),
    };
  });
}

/** A caixa que cerca todas as ruas e a casa. */
export function getStreetsBounds(streets: readonly StreetShape[]): Rect {
  const points = [HOME_POINT, ...streets.flatMap((street) => street.samples)];
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
}
