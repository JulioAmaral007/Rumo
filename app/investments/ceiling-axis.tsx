import { cn, formatCurrencyBRL } from "@/lib/utils";
import type { PriceCeilingMethodId } from "@/services/price-ceiling.service";

const METHOD_NAMES: Record<PriceCeilingMethodId, string> = { bazin: "Bazin", graham: "Graham", gordon: "Gordon" };

export interface AxisMethod {
  id: PriceCeilingMethodId;
  value: number;
  /** O valor que vale como teto: o menor entre os métodos que contam. */
  isCeiling: boolean;
  /** Tirado da conta pela pessoa: aparece riscado. */
  isIgnored: boolean;
}

/** Uma folga depois do maior valor, para o último rótulo não encostar na borda. */
const AXIS_HEADROOM = 1.05;
/** Perto assim (em % do eixo), os rótulos da cotação e do teto se afastam para um lado e para o outro. */
const CROWDED_GAP = 18;

/**
 * Os métodos num eixo só, de R$ 0 ao maior valor: a cotação (ponto), o teto (traço grosso) e a faixa de margem entre os
 * dois. Os outros métodos são traços finos. É desenho do que está escrito em texto: o rótulo de cada marca diz o valor.
 */
export function CeilingAxis({ price, methods, className }: { price: number | null; methods: AxisMethod[]; className?: string }) {
  const values = methods.map((method) => method.value);
  const top = Math.max(...values, price ?? 0) * AXIS_HEADROOM;
  if (values.length === 0 || top <= 0) return null;
  const at = (value: number) => (value / top) * 100;
  const ceiling = methods.find((method) => method.isCeiling) ?? null;
  const pricePos = price !== null && price > 0 ? at(price) : null;
  const ceilingPos = ceiling ? at(ceiling.value) : null;
  const isCrowded = pricePos !== null && ceilingPos !== null && Math.abs(ceilingPos - pricePos) < CROWDED_GAP;
  const summary = [
    price ? `cotação ${formatCurrencyBRL(price)}` : null,
    ...methods.map(
      (method) =>
        `${METHOD_NAMES[method.id]} ${formatCurrencyBRL(method.value)}${method.isCeiling ? ", o teto" : method.isIgnored ? ", fora da conta" : ""}`,
    ),
  ].filter((part): part is string => part !== null);

  return (
    <div role="img" aria-label={`Eixo de R$ 0 a ${formatCurrencyBRL(top)}: ${summary.join("; ")}`} className={cn("relative h-24", className)}>
      <div className="absolute inset-x-0 top-10 h-0.5 bg-line" />
      {pricePos !== null && ceilingPos !== null && ceilingPos > pricePos && (
        <div
          className="motion-size absolute top-8 h-[18px] rounded bg-slice-1/20"
          style={{ left: `${pricePos}%`, width: `${ceilingPos - pricePos}%` }}
        />
      )}
      {methods
        .filter((method) => !method.isCeiling)
        .map((method) => (
          <div key={method.id}>
            <div
              className={cn("absolute top-[30px] h-[22px] w-0.5 rounded-[1px]", method.isIgnored ? "bg-faint/60" : "bg-muted")}
              style={{ left: `calc(${at(method.value)}% - 1px)` }}
            />
            <span
              className={cn(
                "absolute top-0 -translate-x-1/2 whitespace-nowrap text-[12px]",
                method.isIgnored ? "text-faint" : "text-muted",
              )}
              style={{ left: `${Math.min(Math.max(at(method.value), 8), 92)}%` }}
            >
              {METHOD_NAMES[method.id]}{" "}
              <strong className={cn("font-semibold", method.isIgnored ? "line-through" : "text-ink")}>
                {formatCurrencyBRL(method.value)}
              </strong>
              {method.isIgnored && " · fora"}
            </span>
          </div>
        ))}
      {ceiling && ceilingPos !== null && (
        <>
          <div className="absolute top-[26px] h-[30px] w-[3px] rounded-sm bg-good" style={{ left: `calc(${ceilingPos}% - 1.5px)` }} />
          <span
            className={cn(
              "absolute top-[62px] flex flex-col whitespace-nowrap text-[12px] text-muted",
              isCrowded ? "items-start" : "-translate-x-1/2 items-center",
            )}
            style={{ left: `${ceilingPos}%`, transform: isCrowded ? "translateX(-15%)" : undefined }}
          >
            <strong className="text-[13px] font-bold text-good">{formatCurrencyBRL(ceiling.value)}</strong>
            {METHOD_NAMES[ceiling.id]} · teto
          </span>
        </>
      )}
      {pricePos !== null && price !== null && (
        <>
          <div
            className="absolute top-[33px] box-border h-4 w-4 rounded-full border-[3px] border-surface bg-ink"
            style={{ left: `calc(${pricePos}% - 8px)` }}
          />
          <span
            className={cn(
              "absolute top-[62px] flex flex-col whitespace-nowrap text-[12px] text-muted",
              isCrowded ? "items-end" : "-translate-x-1/2 items-center",
            )}
            style={{ left: `${pricePos}%`, transform: isCrowded ? "translateX(-85%)" : undefined }}
          >
            <strong className="text-[13px] font-bold text-ink">{formatCurrencyBRL(price)}</strong>
            cotação
          </span>
        </>
      )}
      <span aria-hidden className="absolute top-[52px] left-0 text-[11px] text-faint">
        R$ 0
      </span>
    </div>
  );
}
