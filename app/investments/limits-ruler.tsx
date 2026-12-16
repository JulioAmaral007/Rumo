import { Check } from "lucide-react";

import { cn } from "@/lib/utils";
import type { AllocationCheck } from "@/types/asset";
import type { ReserveCheck } from "@/types/overview";

import { formatLimitShare, formatShareExact } from "./asset-format";

const oneDecimal = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1, minimumFractionDigits: 1 });
const monthsFormat = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });
const listFormat = new Intl.ListFormat("pt-BR", { type: "conjunction" });

/** A régua vai de 0 a 2× o limite, com o limite no meio: todas as linhas dão para comparar na gravidade. */
const CENTER = 50;

interface RulerRow {
  id: string;
  name: string;
  value: string;
  limit: string;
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

function toRow(check: AllocationCheck): RulerRow {
  const { id, label, kind, limit, share, offenders } = check;
  return {
    id,
    name: offenders.length > 0 ? `${label} · ${offenders[0].ticker}` : label,
    value: formatLimitShare(share, kind, false),
    limit: `${kind === "max" ? "máx." : "mín."} ${formatShareExact(limit)}`,
    delta: formatDeviation((share - limit) * 100, "pp"),
    position: clampPosition(share / limit),
    isMin: kind === "min",
  };
}

function toReserveRow({ months, floorMonths }: ReserveCheck): RulerRow {
  return {
    id: "reserve",
    name: "Reserva de emergência",
    value: `${monthsFormat.format(months)} ${months === 1 ? "mês" : "meses"}`,
    limit: `mín. ${floorMonths} meses`,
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

const GRID = "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 @md:grid-cols-[minmax(150px,1.1fr)_minmax(180px,1.6fr)_92px] @md:gap-x-[18px]";

function RulerLine({ row }: { row: RulerRow }) {
  const low = Math.min(row.position, CENTER);
  const high = Math.max(row.position, CENTER);
  return (
    <li className={cn(GRID, "min-h-[60px] border-t border-line py-2")}>
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="text-[14px] font-medium leading-tight text-ink">{row.name}</span>
        <span className="text-[12px] text-muted">
          <strong className="font-semibold text-ink">{row.value}</strong> · {row.limit}
        </span>
      </div>
      <div aria-hidden className="relative order-last col-span-2 h-6 @md:order-none @md:col-span-1">
        <div className="absolute inset-x-0 top-[7px] h-2.5 rounded-full bg-ink/5" />
        <div
          className={cn("absolute top-[7px] h-2.5 w-1/2 bg-slice-1/20", row.isMin ? "left-1/2 rounded-r-full" : "left-0 rounded-l-full")}
        />
        <div
          className="motion-size absolute top-2.5 h-1 bg-bad/55"
          style={{ left: `${low}%`, width: `${high - low}%` }}
        />
        <div className="absolute inset-y-0 left-[calc(50%-1px)] w-0.5 rounded-[1px] bg-ink" />
        <div
          className="motion-size absolute top-[5px] box-border h-3.5 w-3.5 rounded-full border-[3px] border-surface bg-bad"
          style={{ left: `calc(${row.position}% - 7px)` }}
        />
      </div>
      <span className="money text-right text-[14px] font-semibold text-bad">{row.delta}</span>
    </li>
  );
}

/** "Quanto falta ou sobra em cada limite": uma régua por limite fora, todas centradas no próprio limite. */
export function LimitsRuler({ rows }: { rows: RulerRow[] }) {
  if (rows.length === 0) return null;
  const summary = rows.map((row) => `${row.name} ${row.value}, ${row.limit}`);
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h3 className="text-[15px] font-semibold text-ink">Quanto falta ou sobra em cada limite</h3>
        <span className="text-[13px] text-muted">do mais longe ao mais perto</span>
      </div>
      <ul role="img" aria-label={listFormat.format(summary)} className="flex flex-col">
        {rows.map((row) => (
          <RulerLine key={row.id} row={row} />
        ))}
      </ul>
      <div aria-hidden className={cn(GRID, "border-t border-line pt-2")}>
        <span className="hidden @md:block" />
        <div className="relative col-span-2 h-4 text-[11px] text-muted @md:col-span-1">
          <span className="absolute left-0">0</span>
          <span className="absolute left-1/2 -translate-x-1/2 font-semibold text-ink">limite</span>
          <span className="absolute right-0">2× o limite</span>
        </div>
        <span className="hidden @md:block" />
      </div>
      <span className="mt-1.5 flex items-center gap-2 text-[12px] text-muted">
        <span aria-hidden className="h-2 w-[18px] flex-none rounded-full bg-slice-1/20" />
        Faixa permitida. Todas as linhas usam o limite como centro, então dá pra comparar a gravidade.
      </span>
    </div>
  );
}

interface InsideChip {
  id: string;
  text: string;
  value: string;
  limit: string;
}

/** Os limites cumpridos, em fichas curtas. */
export function getInsideChips(checks: AllocationCheck[], reserveCheck: ReserveCheck | null): InsideChip[] {
  const chips = checks
    .filter((check) => check.isOk)
    .map<InsideChip>((check) => ({
      id: check.id,
      text: check.label,
      value: formatLimitShare(check.share, check.kind, true),
      limit: `${check.kind === "max" ? "máx." : "mín."} ${formatShareExact(check.limit)}`,
    }));
  if (reserveCheck?.isOk) {
    chips.unshift({
      id: "reserve",
      text: "Reserva",
      value: `${monthsFormat.format(reserveCheck.months)} meses`,
      limit: `mín. ${reserveCheck.floorMonths} meses`,
    });
  }
  return chips;
}

export function InsideLimits({ chips, excluded }: { chips: InsideChip[]; excluded: string | null }) {
  if (chips.length === 0 && !excluded) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2 border-t border-line pt-4">
      {chips.length > 0 && (
        <>
          <span className="mr-1 flex items-center gap-1.5 text-[13px] font-semibold text-good">
            <Check className="h-3.5 w-3.5" strokeWidth={2.6} aria-hidden />
            Dentro
          </span>
          {chips.map((chip) => (
            <span key={chip.id} className="rounded-full border border-line px-3 py-1.5 text-[13px] text-muted">
              {chip.text} <strong className="font-semibold text-ink">{chip.value}</strong> · {chip.limit}
            </span>
          ))}
        </>
      )}
      {excluded && <span className="ml-auto flex-1 text-right text-[12px] text-muted">{excluded}</span>}
    </div>
  );
}
