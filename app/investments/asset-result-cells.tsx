import { cn, formatCurrencyBRL } from "@/lib/utils";
import type { ResultTotal } from "@/types/portfolio-analysis";

import { formatChange, formatSigned } from "./asset-format";

/**
 * As colunas da tabela de "Ativos". Estreita, cada linha tem o nome à esquerda e os valores à direita; a partir de um card
 * largo (`@4xl`, container query do card) vira tabela: ativo, quantidade e preço médio, valor, ganho no preço, proventos,
 * resultado e em %. O preço atual ganha coluna própria a partir de `@5xl` (antes dela é uma linha sob o que se pagou), e a
 * barrinha entra quando ainda sobra largura (`@6xl`).
 */
export const ROW_GRID =
  "grid items-center gap-x-4 grid-cols-[minmax(0,1fr)_auto] @4xl:grid-cols-[minmax(0,22fr)_minmax(0,17fr)_minmax(0,12fr)_minmax(0,12fr)_minmax(0,11fr)_minmax(0,12fr)_minmax(0,8fr)] @5xl:grid-cols-[minmax(0,20fr)_minmax(0,16fr)_minmax(0,11fr)_minmax(0,11fr)_minmax(0,11fr)_minmax(0,10fr)_minmax(0,11fr)_minmax(0,7fr)] @6xl:grid-cols-[minmax(0,20fr)_minmax(0,16fr)_minmax(0,11fr)_minmax(0,11fr)_minmax(0,11fr)_minmax(0,10fr)_minmax(0,11fr)_minmax(0,7fr)_minmax(0,12fr)]";

/** O que ainda não chegou ou não dá para saber: zero pareceria um resultado. */
const UNKNOWN = "—";

const toneOf = (value: number) => (value < 0 ? "text-bad" : value > 0 ? "text-good" : "text-muted");

/** A barrinha do resultado: o zero no meio, de −50% a +50%; o que passa disso encosta na ponta. */
function ResultBar({ share }: { share: number | null }) {
  const span = Math.min(Math.max(Math.abs(share ?? 0) * 100, 1.5), 50);
  const isDown = share !== null && share < 0;
  return (
    <span aria-hidden className="relative hidden h-2.5 rounded-full bg-track @6xl:block">
      {share !== null && share !== 0 && (
        <span
          className={cn("absolute inset-y-0 rounded-full motion-size", isDown ? "bg-bad" : "bg-good")}
          style={{ left: `${isDown ? 50 - span : 50}%`, width: `${span}%` }}
        />
      )}
      <span className="absolute -inset-y-1 left-[calc(50%-1px)] w-0.5 bg-faint" />
    </span>
  );
}

/** O preço atual de uma cota ou unidade, na coluna própria. Sem `price` (total e vendidos) só guarda o lugar dela. */
export function PriceCell({ price, hasPrice = true }: { price?: number; hasPrice?: boolean }) {
  return (
    <span className={cn("money hidden text-right text-[15px] @5xl:block", hasPrice ? "text-ink" : "text-faint")}>
      {price !== undefined && (hasPrice ? formatCurrencyBRL(price) : UNKNOWN)}
    </span>
  );
}

interface ResultCellsProps {
  result: ResultTotal;
  /** Sem preço atual não se sabe o ganho no preço; o resultado só aparece se há proventos ou vendas. */
  hasPrice?: boolean;
  /** Os proventos ainda não chegaram. */
  isLoading: boolean;
  hasBar?: boolean;
}

/** As colunas do resultado, só na tabela larga: no preço, em proventos, os dois somados e em %. */
export function ResultCells({ result, hasPrice = true, isLoading, hasBar = true }: ResultCellsProps) {
  const { capitalGain, dividends, total, share } = result;
  const isKnown = !isLoading && (hasPrice || total !== 0);
  const cell = "money hidden text-right text-[15px] @4xl:block";
  return (
    <>
      <span className={cn(cell, hasPrice ? toneOf(capitalGain) : "text-faint")}>{hasPrice ? formatSigned(capitalGain) : UNKNOWN}</span>
      <span className={cn(cell, isLoading || dividends === 0 ? "text-faint" : "text-ink")}>
        {isLoading || dividends === 0 ? UNKNOWN : formatCurrencyBRL(dividends)}
      </span>
      <span className={cn(cell, "font-bold", isKnown ? toneOf(total) : "text-faint")}>{isKnown ? formatSigned(total) : UNKNOWN}</span>
      <span className={cn(cell, "font-bold", isKnown ? toneOf(total) : "text-faint")}>{isKnown ? formatChange(share) : UNKNOWN}</span>
      {hasBar && <ResultBar share={isKnown ? share : null} />}
    </>
  );
}

/** O resultado numa linha só, para o card estreito. */
export function NarrowResult({ result, hasPrice = true, isLoading }: Omit<ResultCellsProps, "hasBar">) {
  const isKnown = !isLoading && (hasPrice || result.total !== 0);
  const unknown = isLoading ? "buscando proventos" : "sem preço atual";
  return (
    <span className={cn("money block text-[12.5px] font-semibold @4xl:hidden", isKnown ? toneOf(result.total) : "text-faint")}>
      {isKnown ? `${formatSigned(result.total)} · ${formatChange(result.share)}` : unknown}
    </span>
  );
}

/** Quanto do resultado são proventos, para o card estreito, que não tem a coluna. */
export function NarrowDividends({ result, isLoading }: { result: ResultTotal; isLoading: boolean }) {
  if (isLoading || result.dividends === 0) return null;
  return (
    <span className="money text-[12.5px] font-normal text-muted @4xl:hidden">{formatCurrencyBRL(result.dividends)} em proventos</span>
  );
}
