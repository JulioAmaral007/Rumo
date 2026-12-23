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
}

/** O desvio sempre com sinal, arredondado para longe do limite: nunca "+0,0 pp" fora dele. */
function formatDeviation(amount: number, unit: string): string {
  const rounded = Math.ceil(Math.abs(amount) * 10 - 1e-6) / 10;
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
  const { id, label, kind, limit, share, offenders } = check;
  return {
    id,
    name: offenders.length > 0 ? listFormat.format(offenders.map((offender) => offender.ticker)) : label,
    detail: `${formatLimitShare(share, kind, false)}, ${limitWord(kind)} ${formatShareExact(limit)}`,
    delta: formatDeviation((share - limit) * 100, "pp"),
    position: clampPosition(share / limit),
    isMin: kind === "min",
  };
}

function toReserveRow({ months, floorMonths }: ReserveCheck): RulerRow {
  return {
    id: "reserve",
    name: "Reserva",
    detail: `${formatMonths(months)}, mínimo ${floorMonths}`,
    delta: formatDeviation(months - floorMonths, "meses"),
    position: clampPosition(months / floorMonths),
    isMin: true,
  };
}

/** Só o que está fora, do mais longe do limite ao mais perto. */
export function getRulerRows(checks: AllocationCheck[], reserveCheck: ReserveCheck | null): RulerRow[] {
  const rows = checks.filter((check) => !check.isOk).map(toRow);
  if (reserveCheck && !reserveCheck.isOk) rows.push(toReserveRow(reserveCheck));
  return rows.sort((a, b) => Math.abs(b.position - CENTER) - Math.abs(a.position - CENTER));
}

/** Os limites cumpridos e o ouro que fica de fora, num parágrafo. `null` sem nada a dizer. */
export function describeInside(checks: AllocationCheck[], reserveCheck: ReserveCheck | null): string | null {
  const inside = checks
    .filter((check) => check.isOk)
    .map(
      ({ label, kind, limit, share }) =>
        `${label.charAt(0).toLowerCase()}${label.slice(1)} (${formatLimitShare(share, kind, true)}, ${limitWord(kind)} ${formatShareExact(limit)})`
    );
  if (reserveCheck?.isOk) inside.unshift(`reserva (${formatMonths(reserveCheck.months)}, mínimo ${reserveCheck.floorMonths})`);
  const gold = checks.flatMap((check) => check.excluded).map((item) => `${item.ticker}, ${formatShareExact(item.share)} do patrimônio`);

  const sentences = [
    inside.length > 0 ? `Dentro do limite: ${listFormat.format(inside)}.` : null,
    gold.length > 0 ? `O ouro fica fora da conta: ${listFormat.format(gold)}.` : null,
  ].filter((sentence): sentence is string => sentence !== null);
  return sentences.length > 0 ? sentences.join(" ") : null;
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

/** Uma régua por limite fora, todas centradas no próprio limite: a parte verde é onde o ponto deveria estar. */
export function RulerLine({ row }: { row: RulerRow }) {
  const low = Math.min(row.position, CENTER);
  const width = Math.abs(row.position - CENTER);
  return (
    <li className="grid min-h-16 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-[18px] border-t border-line py-2.5 @md:grid-cols-[minmax(0,150px)_minmax(0,1fr)_92px] @md:py-0">
      <span className="flex min-w-0 flex-col">
        <span className="text-[15px] font-semibold text-ink">{row.name}</span>
        <span className="text-[13px] text-muted">{row.detail}</span>
      </span>
      <div aria-hidden className="relative order-last col-span-2 h-7 @md:order-none @md:col-span-1">
        <div className="absolute inset-x-0 top-2.5 h-2 rounded-full bg-track" />
        <div className={`absolute top-2.5 h-2 w-1/2 rounded-full bg-chart-soft/60 ${row.isMin ? "left-1/2" : "left-0"}`} />
        <div className="absolute top-3 h-1 bg-bad motion-size" style={{ left: `${low}%`, width: `${width}%` }} />
        <div className="absolute inset-y-px left-[calc(50%-1.5px)] w-[3px] rounded-sm bg-ink" />
        <div
          className="absolute top-[5px] box-border size-[18px] rounded-full border-[3px] border-surface bg-bad motion-size"
          style={{ left: `clamp(0px, calc(${row.position}% - 9px), calc(100% - 18px))` }}
        />
      </div>
      <strong className="money text-right text-[15px] whitespace-nowrap text-bad">{row.delta}</strong>
    </li>
  );
}
