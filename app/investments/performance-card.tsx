"use client";

import { useState } from "react";
import { Waypoints } from "lucide-react";

import { BigMoney } from "@/components/ui/big-money";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import type { AssetPosition, AssetSummary } from "@/types/asset";

import { CLASS_INFO, formatChange, formatSigned } from "./asset-format";

const ROW_LIMIT = 8;
/** A escala nunca fica menor que isto de ponta a ponta: variações mínimas não viram barras enormes. */
const MIN_SPAN = 0.05;
const MIN_DOT = 12;
const MAX_DOT = 26;

const rowGrid = "grid grid-cols-[4.75rem_minmax(0,1fr)_4.25rem] items-center gap-2 px-2 @md:grid-cols-[6.5rem_minmax(0,1fr)_4.75rem] @md:gap-3";
/** A folga dos lados da pista: o ponto na ponta da escala não encosta nos nomes. */
const trackInset = "absolute inset-y-0 right-3.5 left-3.5";

interface Scale {
  /** A posição, em %, de uma variação (0,1 = 10%). */
  toPercent: (share: number) => number;
}

function getScale(positions: AssetPosition[]): Scale {
  const shares = positions.map((position) => position.gainShare);
  const low = Math.min(0, ...shares);
  const high = Math.max(0, ...shares);
  const span = Math.max(high - low, MIN_SPAN);
  return { toPercent: (share) => ((share - low) / span) * 100 };
}

interface RowProps {
  position: AssetPosition;
  scale: Scale;
  /** O diâmetro do ponto, em pixels. */
  size: number;
  isActive: boolean;
  onActivate: () => void;
}

/** Uma linha do preço médio (o traço do zero) até o preço de hoje (o ponto). */
function Row({ position, scale, size, isActive, onActivate }: RowProps) {
  const { asset, gain, gainShare } = position;
  const isDown = gain < 0;
  const zero = scale.toPercent(0);
  const end = scale.toPercent(gainShare);

  return (
    // Quando o card estica, as linhas dividem a altura que sobra.
    <li className="min-h-11 flex-1">
      <button
        type="button"
        onClick={onActivate}
        onFocus={onActivate}
        onPointerEnter={(event) => event.pointerType === "mouse" && onActivate()}
        aria-pressed={isActive}
        aria-label={`${asset.ticker}: ${formatChange(gainShare)}, ${formatSigned(gain)}`}
        className={cn(rowGrid, "h-full w-full cursor-pointer text-left", isActive && "rounded-xl bg-sunken")}
      >
        <span className="truncate text-[13px] font-medium text-ink">{asset.ticker}</span>
        <span className="relative h-full" aria-hidden>
          <span className={trackInset}>
            <span className="absolute inset-y-0 w-px -translate-x-1/2 bg-ink/30" style={{ left: `${zero}%` }} />
            <span
              className={cn("absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full motion-size", isDown ? "bg-bad/55" : "bg-lime")}
              style={{ left: `${Math.min(zero, end)}%`, width: `${Math.abs(end - zero)}%` }}
            />
            <span
              className={cn(
                "absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-surface motion-size",
                isDown ? "bg-bad" : "bg-surplus"
              )}
              style={{ left: `${end}%`, width: size, height: size }}
            />
          </span>
        </span>
        <span className={cn("money text-right text-[13px] font-semibold", isDown ? "text-bad" : "text-good")}>
          {formatChange(gainShare)}
        </span>
      </button>
    </li>
  );
}

/** O painel acima do gráfico: os números do ativo apontado. */
function Readout({ position }: { position: AssetPosition }) {
  const { asset, price, averagePrice, gain, value, priceSource } = position;

  return (
    <div className="rounded-[20px] bg-sunken px-[18px] py-4">
      <p className="flex flex-wrap items-baseline justify-between gap-x-3 text-[13px] text-muted">
        <span className="min-w-0 truncate">
          <strong className="font-semibold text-ink">{asset.ticker}</strong> · {CLASS_INFO[asset.assetClass].label}
        </span>
        <span className="money">vale {formatCurrencyBRL(value)}</span>
      </p>
      <p
        className={cn(
          "display mt-0.5 text-[clamp(32px,3.4vw,40px)] leading-tight",
          gain < 0 ? "text-bad" : "text-ink"
        )}
      >
        <BigMoney value={Math.abs(gain)} instant />
        <span className="ml-2 text-[0.42em] font-semibold tracking-normal text-muted">
          {gain < 0 ? "de perda" : "de ganho"}
        </span>
      </p>
      <p className="money mt-0.5 text-[13px] text-muted">
        Preço médio {formatCurrencyBRL(averagePrice)} → hoje {formatCurrencyBRL(price)}
        {priceSource === "manual" && " (digitado)"}
      </p>
    </div>
  );
}

/** Quanto cada ativo andou desde a compra: do preço médio pago ao preço de hoje, todos na mesma escala. */
export function PerformanceCard({ summary, className }: { summary: AssetSummary; className?: string }) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);

  // Sem preço atual não há o que comparar. Os maiores primeiro: são os que ficam quando a lista é cortada.
  const priced = summary.groups
    .flatMap((group) => group.positions)
    .filter((position) => position.priceSource !== "cost")
    .sort((a, b) => b.value - a.value);
  const shown = (showAll ? priced : priced.slice(0, ROW_LIMIT)).toSorted((a, b) => b.gainShare - a.gainShare);
  const active = shown.find((position) => position.asset.id === activeId) ?? priced[0];
  // A escala é a de todos: abrir a lista não move os pontos.
  const scale = getScale(priced);
  const biggest = priced[0]?.value ?? 0;
  // A área do ponto, e não o diâmetro, acompanha o valor.
  const sizeOf = (value: number) => Math.round(MIN_DOT + (MAX_DOT - MIN_DOT) * Math.sqrt(value / (biggest || 1)));
  const rising = priced.filter((position) => position.gain > 0).length;
  const falling = priced.filter((position) => position.gain < 0).length;

  return (
    <Card className={cn("@container flex flex-col", className)}>
      <CardHeader icon={Waypoints} title="Quanto cada ativo andou" aside="desde a compra, até hoje" />

      {!active ? (
        <div className="flex flex-1 items-center justify-center rounded-[20px] border border-dashed border-ink/20 px-4 py-10 text-center">
          <p className="max-w-sm text-[13px] text-muted">
            Nenhum ativo tem preço atual para comparar com o preço médio. Os pontos aparecem com a cotação ou com um
            preço digitado.
          </p>
        </div>
      ) : (
        <>
          <Readout position={active} />

          <div className="mt-4 flex flex-1 flex-col">
            <div className={rowGrid} aria-hidden>
              <span />
              <span className="relative h-5">
                <span className={trackInset}>
                  <span
                    className="absolute bottom-0 whitespace-nowrap text-[11px] text-faint"
                    // O nome do traço não passa das bordas quando ele fica numa ponta.
                    style={{ left: `${scale.toPercent(0)}%`, transform: `translateX(-${scale.toPercent(0)}%)` }}
                  >
                    preço médio
                  </span>
                </span>
              </span>
              <span />
            </div>
            <ul className="flex flex-1 flex-col">
              {shown.map((position) => (
                <Row
                  key={position.asset.id}
                  position={position}
                  scale={scale}
                  size={sizeOf(position.value)}
                  isActive={position.asset.id === active.asset.id}
                  onActivate={() => setActiveId(position.asset.id)}
                />
              ))}
            </ul>
          </div>

          {priced.length > ROW_LIMIT && (
            <Button variant="ghost" size="sm" onClick={() => setShowAll((value) => !value)} className="mt-2 self-center">
              {showAll ? "Mostrar menos" : `Ver todos (${priced.length})`}
            </Button>
          )}

          <p className="mt-3 text-[13px] text-muted">
            <strong className="font-semibold text-ink">{rising}</strong> acima do preço médio
            {falling > 0 && (
              <>
                {" · "}
                <strong className="font-semibold text-ink">{falling}</strong> abaixo
              </>
            )}
            .
          </p>
        </>
      )}

      <p className="mt-2 text-[12px] text-faint">
        Quanto maior o ponto, mais o ativo vale hoje. Não conta proventos nem o que já foi vendido.
        {summary.atCost > 0 &&
          ` ${summary.atCost === 1 ? "1 ativo sem preço atual fica" : `${summary.atCost} ativos sem preço atual ficam`} de fora.`}
      </p>
    </Card>
  );
}
