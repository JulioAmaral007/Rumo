import { monthLabel, monthName, monthShortLabel } from "@/lib/month";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import type { WealthPoint } from "@/types/portfolio-analysis";

import { monthColumns } from "../_dashboard/chart-parts";
import type { useScrub } from "../_dashboard/use-scrub";

interface GrowthChartProps {
  history: WealthPoint[];
  /** O mês na leitura de cima: o apontado ou o último. */
  activeIndex: number;
  scrub: ReturnType<typeof useScrub>;
}

/** Folga acima do maior valor, para o total escrito caber sobre a linha. */
const HEADROOM = 1.2;
const whole = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });
const compact = new Intl.NumberFormat("pt-BR", { notation: "compact", maximumFractionDigits: 1 });

/** Até quantos meses cada um tem o nome embaixo; acima disso, só alguns, com o ano. */
const MAX_NAMED_MONTHS = 12;
const SPARSE_LABELS = 6;

/** Linhas de apoio em valores redondos, de três a cinco delas. */
function getTicks(top: number): number[] {
  const magnitude = 10 ** Math.floor(Math.log10(top));
  const step = [0.2, 0.25, 0.5, 1, 2, 2.5, 5].map((size) => size * magnitude).find((size) => top / size <= 5) ?? magnitude;
  return Array.from({ length: Math.floor(top / step) }, (_, index) => (index + 1) * step);
}

const LINE = { fill: "none", vectorEffect: "non-scaling-stroke", strokeLinejoin: "round", strokeLinecap: "round" } as const;

/**
 * A leitura desliza até o mês apontado em vez de saltar. Ponto e marca andam juntos, e como `left` e `top` têm a mesma
 * curva, de um mês para o vizinho o ponto percorre a própria linha.
 */
const GLIDE = "transition-[left,top,opacity] duration-300";

function Dot({ x, y, className }: { x: number; y: number; className: string }) {
  return (
    <span
      aria-hidden
      className={cn("pointer-events-none absolute h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-surface", GLIDE, className)}
      style={{ left: `${x}%`, top: `${y}%` }}
    />
  );
}

/**
 * Duas áreas empilhadas, na mesma escala. Os ativos ficam embaixo para a linha deles seguir contínua: a reserva entra por
 * cima, no mês do primeiro saldo, sem empurrá-los.
 */
export function GrowthChart({ history, activeIndex, scrub }: GrowthChartProps) {
  const count = history.length;
  const domain = Math.max(1, ...history.map((point) => point.total)) * HEADROOM;
  const toY = (value: number) => 100 - (value / domain) * 100;
  const toX = (index: number) => ((index + 0.5) / count) * 100;
  const coordsOf = (points: WealthPoint[], start: number, read: (point: WealthPoint) => number) =>
    points.map((point, index) => `${start + index + 0.5},${toY(read(point))}`);

  const assets = coordsOf(history, 0, (point) => point.assetsAtCost);
  const reserveStart = history.findIndex((point) => point.reserve > 0);
  const withReserve = reserveStart === -1 ? [] : history.slice(reserveStart);
  const totals = coordsOf(withReserve, reserveStart, (point) => point.total);
  const floor = coordsOf(withReserve, reserveStart, (point) => point.assetsAtCost).reverse();

  const active = history[activeIndex];
  const last = count - 1;
  const hasAssets = history.some((point) => point.assetsAtCost > 0);
  const isSparse = count > MAX_NAMED_MONTHS;
  const labelStep = isSparse ? Math.ceil(count / SPARSE_LABELS) : 1;
  // Números só onde a linha muda de história: as pontas e os dois lados da entrada da reserva. O resto está na leitura.
  const labelled = new Set([history.findIndex((point) => point.total > 0), last]);
  if (reserveStart > 0) labelled.add(reserveStart - 1).add(reserveStart);

  return (
    // A folga da esquerda é dos valores das linhas de apoio, que só cabem num card largo.
    <div className="flex flex-1 flex-col gap-2 @2xl:pl-14">
      <div className="relative min-h-[180px] flex-1 @2xl:min-h-[250px]">
        {getTicks(domain).map((tick) => (
          <span key={tick} aria-hidden className="absolute inset-x-0 h-px bg-line" style={{ top: `${toY(tick)}%` }}>
            <span className="money absolute right-full mr-2.5 hidden -translate-y-1/2 text-[12px] whitespace-nowrap text-muted @2xl:block">
              {compact.format(tick)}
            </span>
          </span>
        ))}
        <svg viewBox={`0 0 ${count} 100`} preserveAspectRatio="none" aria-hidden className="absolute inset-0 h-full w-full overflow-visible">
          {hasAssets && <path d={`M0.5,100L${assets.join("L")}L${count - 0.5},100Z`} className="fill-slice-2 opacity-40" />}
          {totals.length > 0 && <path d={`M${totals.join("L")}L${floor.join("L")}Z`} className="fill-asset-reserve opacity-55" />}
          {hasAssets && <path d={`M${assets.join("L")}`} {...LINE} stroke="var(--slice-2)" strokeWidth="3" />}
          {totals.length > 0 && <path d={`M${totals.join("L")}`} {...LINE} stroke="var(--ink)" strokeWidth="3" />}
        </svg>
        <span aria-hidden className="absolute inset-x-0 bottom-0 h-px bg-line" />

        <span
          aria-hidden
          className={cn("absolute inset-y-0 w-px bg-faint", GLIDE, scrub.index === null && "opacity-0")}
          style={{ left: `${toX(activeIndex)}%` }}
        />
        {hasAssets && <Dot x={toX(activeIndex)} y={toY(active.assetsAtCost)} className="bg-slice-2" />}
        {/* Sem reserva no mês, o total é o dos ativos: o ponto dele some sobre o outro. */}
        {reserveStart !== -1 && (
          <Dot x={toX(activeIndex)} y={toY(active.total)} className={cn("bg-ink", active.reserve <= 0 && "opacity-0")} />
        )}

        {history.map(
          (point, index) =>
            labelled.has(index) &&
            point.total > 0 && (
              <span
                key={point.month}
                aria-hidden
                // Card estreito: só o último cabe sem encostar no vizinho.
                className={cn("money absolute -translate-x-1/2 rounded-md bg-surface/85 px-1 text-[13px] font-bold text-ink @3xl:text-[14px]", index !== last && "hidden @3xl:block")}
                style={{ left: `${toX(index)}%`, top: `calc(${toY(point.total)}% - 32px)` }}
              >
                {whole.format(point.total)}
              </span>
            )
        )}

        <div className="absolute inset-0 grid touch-pan-y select-none" style={monthColumns(count)} {...scrub.handlers}>
          {history.map((point, index) => (
            <button
              key={point.month}
              type="button"
              aria-label={`${monthLabel(point.month)}: ${formatCurrencyBRL(point.total)}, ativos ${formatCurrencyBRL(point.assetsAtCost)}, reserva ${formatCurrencyBRL(point.reserve)}`}
              onFocus={(event) => event.target.matches(":focus-visible") && scrub.setIndex(index)}
              className="min-w-0 cursor-default rounded-[10px]"
            />
          ))}
        </div>
      </div>

      <div aria-hidden className="grid" style={monthColumns(count)}>
        {history.map((point, index) => (
          <span
            key={point.month}
            className={cn("flex justify-center text-[11px] whitespace-nowrap transition-colors @md:text-[12px] @3xl:text-[13px]", index === activeIndex ? "font-bold text-ink" : "text-muted")}
          >
            {(last - index) % labelStep === 0 && (isSparse ? monthShortLabel(point.month) : monthName(point.month).slice(0, 3))}
          </span>
        ))}
      </div>
    </div>
  );
}
