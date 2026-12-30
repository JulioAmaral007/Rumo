import { Check } from "lucide-react";

import { cn } from "@/lib/utils";
import { STALE_PRICE_DAYS } from "@/services/asset.service";
import type { AllocationCheck, OutdatedPrices } from "@/types/asset";
import type { ReserveCheck } from "@/types/overview";

import { formatLimitShare, formatShareExact } from "./asset-format";

const oneDecimal = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1, minimumFractionDigits: 1 });
const monthsFormat = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });
const listFormat = new Intl.ListFormat("pt-BR", { type: "conjunction" });

/** A régua vai de 0 a 2× o limite, com o limite no meio: todas as linhas dão para comparar na gravidade. */
const CENTER = 50;

export interface RulerRow {
  id: string;
  name: string;
  detail: string;
  delta: string;
  /** Onde a carteira está na régua, de 0 a 100 (50 = no limite). */
  position: number;
  /** Num piso a faixa permitida fica à direita do limite; num teto, à esquerda. */
  isMin: boolean;
  isOk: boolean;
}

/**
 * A distância até o limite, sempre com sinal. Fora dele, arredonda para longe (nunca "+0,0 pp"); dentro, para o mais
 * próximo, como a fatia escrita ao lado do nome.
 */
function formatDeviation(amount: number, unit: string, isOk: boolean): string {
  const tenths = Math.abs(amount) * 10;
  const rounded = (isOk ? Math.round(tenths) : Math.ceil(tenths - 1e-6)) / 10;
  if (rounded === 0) return "no limite";
  return `${amount > 0 ? "+" : "−"}${oneDecimal.format(rounded)} ${unit}`;
}

function clampPosition(ratio: number): number {
  return Math.min(Math.max(ratio * CENTER, 0), 100);
}

const limitWord = (kind: "max" | "min") => (kind === "max" ? "máximo" : "mínimo");

function formatMonths(months: number): string {
  return `${monthsFormat.format(months)} ${months === 1 ? "mês" : "meses"}`;
}

function toRow(check: AllocationCheck): RulerRow {
  const { id, label, kind, limit, share, isOk, offenders } = check;
  // Nos limites por ativo, a fatia é a do maior deles: sem dizer isso, pareceria a soma.
  const isBiggest = (id === "single-stock" || id === "single-fii") && isOk && share > 0;
  return {
    id,
    name: offenders.length > 0 ? listFormat.format(offenders.map((offender) => offender.ticker)) : label,
    detail: `${isBiggest ? "maior " : ""}${formatLimitShare(share, kind, isOk)}, ${limitWord(kind)} ${formatShareExact(limit)}`,
    delta: formatDeviation((share - limit) * 100, "pp", isOk),
    position: clampPosition(share / limit),
    isMin: kind === "min",
    isOk,
  };
}

function toReserveRow({ months, floorMonths, isOk }: ReserveCheck): RulerRow {
  return {
    id: "reserve",
    name: "Reserva",
    detail: `${formatMonths(months)}, mínimo ${floorMonths}`,
    delta: formatDeviation(months - floorMonths, "meses", isOk),
    position: clampPosition(months / floorMonths),
    isMin: true,
    isOk,
  };
}

/** Todos os limites: os que estão fora, do mais longe ao mais perto, e depois os cumpridos, do mais perto de estourar. */
export function getRulerRows(checks: AllocationCheck[], reserveCheck: ReserveCheck | null): RulerRow[] {
  const rows = checks.map(toRow);
  if (reserveCheck) rows.push(toReserveRow(reserveCheck));
  const distance = (row: RulerRow) => Math.abs(row.position - CENTER);
  return rows.sort((a, b) => {
    if (a.isOk !== b.isOk) return a.isOk ? 1 : -1;
    return a.isOk ? distance(a) - distance(b) : distance(b) - distance(a);
  });
}

/** O ouro que fica fora do piso dos internacionais, com a fatia de cada. `null` sem ouro. */
export function describeGold(checks: AllocationCheck[]): string | null {
  const gold = checks.flatMap((check) => check.excluded).map((item) => `${item.ticker}, ${formatShareExact(item.share)} do patrimônio`);
  return gold.length > 0 ? `O ouro fica fora da conta dos internacionais: ${listFormat.format(gold)}.` : null;
}

/** Os limites são tão bons quanto os preços: o que não está atualizado é dito, com o nome. */
export function describeOutdated(outdated: OutdatedPrices, isLoading: boolean): string[] {
  const { atCost, stale } = outdated;
  if (isLoading) return ["Buscando as cotações: por enquanto, as fatias usam o preço digitado ou o preço médio."];
  return [
    atCost.length > 0 ? `Sem preço atual, contados pelo preço médio: ${listFormat.format(atCost)}.` : null,
    stale.length > 0 ? `Preço digitado há mais de ${STALE_PRICE_DAYS} dias: ${listFormat.format(stale)}.` : null,
  ].filter((warning): warning is string => warning !== null);
}

/** Uma régua por limite, todas centradas no próprio limite: a parte verde é onde o ponto deve estar. */
export function RulerLine({ row }: { row: RulerRow }) {
  const low = Math.min(row.position, CENTER);
  const width = Math.abs(row.position - CENTER);
  return (
    <li className="relative grid min-h-16 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-[18px] border-t border-line py-2.5 @md:grid-cols-[minmax(0,150px)_minmax(0,1fr)_104px] @md:py-0">
      <span className="flex min-w-0 flex-col">
        <span className="text-[15px] font-semibold text-ink">{row.name}</span>
        <span className="text-[13px] text-muted">{row.detail}</span>
      </span>
      <div aria-hidden className="relative order-last col-span-2 h-7 @md:order-none @md:col-span-1">
        <div className="absolute inset-x-0 top-2.5 h-2 rounded-full bg-track" />
        <div className={`absolute top-2.5 h-2 w-1/2 rounded-full bg-chart-soft/60 ${row.isMin ? "left-1/2" : "left-0"}`} />
        {!row.isOk && (
          <div className="absolute top-3 h-1 bg-bad motion-size" style={{ left: `${low}%`, width: `${width}%` }} />
        )}
        <div className="absolute inset-y-px left-[calc(50%-1.5px)] w-[3px] rounded-sm bg-ink" />
        <div
          className={cn(
            "absolute top-[5px] box-border size-[18px] rounded-full border-[3px] border-surface motion-size",
            row.isOk ? "bg-surplus" : "bg-bad"
          )}
          style={{ left: `clamp(0px, calc(${row.position}% - 9px), calc(100% - 18px))` }}
        />
      </div>
      <strong
        className={cn(
          "money flex items-center justify-end gap-1 text-[15px] whitespace-nowrap",
          row.isOk ? "text-good" : "text-bad"
        )}
      >
        {row.isOk && <Check className="h-3.5 w-3.5 flex-none" aria-hidden />}
        {row.delta}
        <span className="sr-only">{row.isOk ? ", dentro do limite" : ", fora do limite"}</span>
      </strong>
    </li>
  );
}
