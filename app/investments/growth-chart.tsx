import { monthLabel, monthName, monthShortLabel } from "@/lib/month";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import { getKindValue } from "@/services/wealth-history.service";
import type { WealthPoint } from "@/types/portfolio-analysis";

import { monthColumns } from "../_dashboard/chart-parts";
import type { useScrub } from "../_dashboard/use-scrub";
import { GrowthTooltip } from "./growth-tooltip";
import { getKindLineColor, type Kind, KIND_LABELS, type LineId } from "./wealth-kinds";

interface GrowthChartProps {
  history: WealthPoint[];
  /** Os tipos com algum valor no período: uma linha para cada. */
  kinds: readonly Kind[];
  /** O mês na leitura de cima: o apontado ou o último. */
  activeIndex: number;
  /** Quanto mudou no mês apontado, já escrito. */
  change: string;
  scrub: ReturnType<typeof useScrub>;
  /** A linha em destaque: a mais perto do mouse ou a do nome apontado na legenda. */
  highlighted: LineId | null;
  onHighlight: (line: LineId | null) => void;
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
const GLIDE = "transition-[left,top,opacity] duration-200";

/** A que distância do mouse, em pixels, uma linha se destaca: sem precisar acertar o traço. */
const REACH = 28;

function Dot({ x, y, color, isHidden = false }: { x: number; y: number; color: string; isHidden?: boolean }) {
  return (
    <span
      aria-hidden
      className={cn("pointer-events-none absolute h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-surface", GLIDE, isHidden && "opacity-0")}
      style={{ left: `${x}%`, top: `${y}%`, background: color }}
    />
  );
}

/**
 * Uma linha por tipo, cada uma a partir do zero e todas na mesma escala, e a do total por cima delas. A linha de um tipo
 * começa no primeiro mês em que ele tem valor; a da reserva é tracejada, para não depender só da cor.
 */
export function GrowthChart(props: GrowthChartProps) {
  const { history, kinds, activeIndex, change, scrub, highlighted, onHighlight } = props;
  const count = history.length;
  const domain = Math.max(1, ...history.map((point) => point.total)) * HEADROOM;
  const toY = (value: number) => 100 - (value / domain) * 100;
  const toX = (index: number) => ((index + 0.5) / count) * 100;
  const coordsOf = (read: (point: WealthPoint) => number) => {
    const start = Math.max(0, history.findIndex((point) => read(point) > 0));
    return history.slice(start).map((point, index) => `${start + index + 0.5},${toY(read(point))}`);
  };
  // O primeiro ponto repetido faz um mês sozinho virar um ponto, em vez de nada.
  const pathOf = (coords: string[]) => `M${coords[0]}L${coords.join("L")}`;

  const lines = kinds.map((kind) => ({
    kind,
    color: getKindLineColor(kind),
    path: pathOf(coordsOf((point) => getKindValue(point, kind))),
  }));
  // Com um tipo só, o total é a própria linha dele.
  const hasTotal = lines.length > 1;
  const areaColor = hasTotal ? "var(--track)" : (lines[0]?.color ?? "var(--track)");
  const totals = coordsOf((point) => point.total);
  const reserveStart = history.findIndex((point) => point.reserve > 0);

  /** A linha mais perto do mouse, medida onde ele está, e não no mês: entre dois meses a linha já subiu ou desceu. */
  function findLine(event: React.PointerEvent<HTMLElement>): LineId | null {
    // A área do mouse desce até os nomes dos meses; a do desenho é a do pai.
    const plot = event.currentTarget.parentElement?.getBoundingClientRect();
    if (!plot || !hasTotal) return null;
    const position = Math.min(count - 1, Math.max(0, ((event.clientX - plot.left) / plot.width) * count - 0.5));
    const before = history[Math.floor(position)];
    const after = history[Math.ceil(position)];
    const offset = position - Math.floor(position);
    const pointerY = event.clientY - plot.top;

    let nearest: LineId | null = null;
    let distance = REACH;
    for (const id of ["total", ...kinds] as const) {
      const read = (point: WealthPoint) => (id === "total" ? point.total : getKindValue(point, id));
      // Antes do primeiro valor a linha ainda não foi desenhada.
      if (read(before) <= 0) continue;
      const value = read(before) + (read(after) - read(before)) * offset;
      const gap = Math.abs((toY(value) / 100) * plot.height - pointerY);
      if (gap < distance) {
        nearest = id;
        distance = gap;
      }
    }
    return nearest;
  }
  const isDimmed = (id: LineId) => hasTotal && highlighted !== null && highlighted !== id;

  const active = history[activeIndex];
  const last = count - 1;
  const isSparse = count > MAX_NAMED_MONTHS;
  const labelStep = isSparse ? Math.ceil(count / SPARSE_LABELS) : 1;
  // Números só onde a linha muda de história: as pontas e os dois lados da entrada da reserva. O resto está na leitura.
  const labelled = new Set([history.findIndex((point) => point.total > 0), last]);
  if (reserveStart > 0) labelled.add(reserveStart - 1).add(reserveStart);

  return (
    // A folga da esquerda é dos valores das linhas de apoio, que só cabem num card largo.
    <div className="flex flex-1 flex-col gap-2 @2xl:pl-14">
      <div className="relative min-h-[180px] flex-1 @2xl:min-h-[300px]">
        {getTicks(domain).map((tick) => (
          <span key={tick} aria-hidden className="absolute inset-x-0 h-px bg-line" style={{ top: `${toY(tick)}%` }}>
            <span className="money absolute right-full mr-2.5 hidden -translate-y-1/2 text-[12px] whitespace-nowrap text-muted @2xl:block">
              {compact.format(tick)}
            </span>
          </span>
        ))}
        <svg viewBox={`0 0 ${count} 100`} preserveAspectRatio="none" aria-hidden className="absolute inset-0 h-full w-full overflow-visible">
          <path
            d={`M${count - totals.length + 0.5},100L${totals.join("L")}L${count - 0.5},100Z`}
            fill={areaColor}
            className={hasTotal ? "opacity-45" : "opacity-15"}
          />
          {hasTotal && <path d={pathOf(totals)} {...LINE} stroke="var(--ink)" strokeWidth="3" className={cn("transition-opacity", isDimmed("total") && "opacity-20")} />}
          {lines.map(({ kind, color, path }) => (
            <path
              key={kind}
              d={path}
              {...LINE}
              stroke={color}
              strokeWidth={kind === highlighted ? 4 : 2.5}
              strokeDasharray={kind === "reserve" ? "7 6" : undefined}
              className={cn("transition-opacity", isDimmed(kind) && "opacity-20")}
            />
          ))}
        </svg>
        <span aria-hidden className="absolute inset-x-0 bottom-0 h-px bg-line" />

        <span
          aria-hidden
          className={cn("absolute inset-y-0 w-px bg-faint", GLIDE, scrub.index === null && "opacity-0")}
          style={{ left: `${toX(activeIndex)}%` }}
        />
        {hasTotal && <Dot x={toX(activeIndex)} y={toY(active.total)} color="var(--ink)" isHidden={active.total <= 0 || isDimmed("total")} />}
        {lines.map(({ kind, color }) => {
          const value = getKindValue(active, kind);
          return <Dot key={kind} x={toX(activeIndex)} y={toY(value)} color={color} isHidden={value <= 0 || isDimmed(kind)} />;
        })}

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

        {scrub.isMouse && (
          <GrowthTooltip
            point={active}
            kinds={hasTotal ? kinds : []}
            change={change}
            highlighted={highlighted}
            x={toX(activeIndex)}
            className={GLIDE}
          />
        )}

        {/* Desce até os nomes dos meses: apontar o nome também lê o mês. */}
        <div
          className="absolute inset-x-0 top-0 -bottom-7 grid touch-pan-y select-none"
          style={monthColumns(count)}
          {...scrub.handlers}
          onPointerMove={(event) => {
            scrub.handlers.onPointerMove(event);
            // No toque não há destaque: o dedo procura o mês, e apagar as outras linhas atrapalharia.
            if (event.pointerType === "mouse") onHighlight(findLine(event));
          }}
          onPointerLeave={(event) => {
            scrub.handlers.onPointerLeave(event);
            onHighlight(null);
          }}
        >
          {history.map((point, index) => (
            <button
              key={point.month}
              type="button"
              aria-label={`${monthLabel(point.month)}: ${formatCurrencyBRL(point.total)}${hasTotal ? kinds.map((kind) => `, ${KIND_LABELS[kind]} ${formatCurrencyBRL(getKindValue(point, kind))}`).join("") : ""}`}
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
