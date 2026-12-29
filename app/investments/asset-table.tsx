import { useState } from "react";

import { cn, formatCurrencyBRL } from "@/lib/utils";
import { GOLD_TICKERS } from "@/services/asset.service";
import type { AssetGroup, AssetPosition, AssetSummary } from "@/types/asset";

import { CLASS_INFO, formatChange, formatQuantity, formatShareExact, formatSigned, INTERNATIONAL_KIND_INFO } from "./asset-format";
import { CLASS_ICONS } from "./asset-icons";
import { FoldButton, FoldPanel } from "./fold";

/**
 * As colunas. Estreita, cada linha tem o nome à esquerda e o valor à direita; a partir de um card largo (`@4xl`,
 * container query do card) vira tabela: ativo, quantidade e preço médio, valor, resultado, em % e a barrinha.
 */
const ROW_GRID =
  "grid items-center gap-x-4 grid-cols-[minmax(0,1fr)_auto] @4xl:grid-cols-[minmax(0,26fr)_minmax(0,20fr)_minmax(0,12fr)_minmax(0,13fr)_minmax(0,9fr)_minmax(0,20fr)]";

const toneOf = (value: number) => (value < 0 ? "text-bad" : value > 0 ? "text-good" : "text-muted");

/** O que cada ETF segue, por código: o ticker sozinho não diz. Um ETF novo na carteira entra aqui; o ouro vem de `GOLD_TICKERS`. */
const ETF_DESCRIPTIONS: Partial<Record<string, string>> = {
  IVVB11: "ETF do S&P 500",
};

function describeEtf(ticker: string): string | null {
  const code = ticker.toLocaleUpperCase();
  return GOLD_TICKERS.includes(code) ? "ETF de ouro" : (ETF_DESCRIPTIONS[code] ?? null);
}

/** O que o nome da classe não diz: o que o ETF segue, o tipo do exterior e o preço que não vem de cotação. */
function describeAsset({ asset, priceSource }: AssetPosition): string | null {
  const parts = [
    describeEtf(asset.ticker),
    asset.internationalKind ? INTERNATIONAL_KIND_INFO[asset.internationalKind].label : null,
    priceSource === "manual" ? "preço digitado" : priceSource === "cost" ? "sem preço atual" : null,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(", ") : null;
}

/** A barrinha do resultado: o zero no meio, de −50% a +50%; o que passa disso encosta na ponta. */
function ResultBar({ gainShare, hasPrice }: { gainShare: number; hasPrice: boolean }) {
  const span = Math.min(Math.max(Math.abs(gainShare) * 100, 1.5), 50);
  const isDown = gainShare < 0;
  return (
    <span aria-hidden className="relative hidden h-2.5 rounded-full bg-track @4xl:block">
      {hasPrice && gainShare !== 0 && (
        <span
          className={cn("absolute inset-y-0 rounded-full motion-size", isDown ? "bg-bad" : "bg-good")}
          style={{ left: `${isDown ? 50 - span : 50}%`, width: `${span}%` }}
        />
      )}
      <span className="absolute -inset-y-1 left-[calc(50%-1px)] w-0.5 bg-faint" />
    </span>
  );
}

function PositionRow({ position, onOpen }: { position: AssetPosition; onOpen: (id: string) => void }) {
  const { asset, quantity, averagePrice, value, gain, gainShare, priceSource } = position;
  const hasPrice = priceSource !== "cost";
  const paid = `${formatQuantity(quantity)} × ${formatCurrencyBRL(averagePrice)}`;
  const detail = describeAsset(position);
  return (
    <li className="border-t border-line">
      <button
        type="button"
        onClick={() => onOpen(asset.id)}
        title="Ver e editar"
        className={cn(ROW_GRID, "min-h-[60px] w-full cursor-pointer py-2.5 text-left transition-colors hover:bg-sunken")}
      >
        <span className="flex min-w-0 items-center gap-3">
          <span aria-hidden className={cn("size-2.5 flex-none rounded-[3px]", CLASS_INFO[asset.assetClass].color)} />
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-[15px] font-bold text-ink">{asset.ticker}</span>
            {detail && <span className="text-[13px] leading-tight text-muted">{detail}</span>}
            <span className="money text-[12.5px] text-muted @4xl:hidden">{paid}</span>
          </span>
        </span>

        <span className="money hidden text-[15px] text-ink @4xl:block">{paid}</span>

        <span className="text-right">
          <span className="money block text-[15px] font-bold text-ink">{formatCurrencyBRL(value)}</span>
          {/* Estreito, o resultado fica embaixo do valor; na tabela larga ele tem coluna própria. */}
          <span className={cn("money block text-[12.5px] font-semibold @4xl:hidden", hasPrice ? toneOf(gain) : "text-faint")}>
            {hasPrice ? `${formatSigned(gain)} · ${formatChange(gainShare)}` : "sem preço atual"}
          </span>
        </span>

        <span className={cn("money hidden text-right text-[15px] font-semibold @4xl:block", hasPrice ? toneOf(gain) : "text-faint")}>
          {hasPrice ? formatSigned(gain) : "—"}
        </span>
        <span className={cn("money hidden text-right text-[15px] font-bold @4xl:block", hasPrice ? toneOf(gain) : "text-faint")}>
          {hasPrice ? formatChange(gainShare) : "—"}
        </span>
        <ResultBar gainShare={gainShare} hasPrice={hasPrice} />
        <span className="sr-only">, ver e editar</span>
      </button>
    </li>
  );
}

interface GroupProps {
  group: AssetGroup;
  /** O patrimônio todo (ativos e reserva), para a fatia da classe. */
  netWorth: number;
  isCollapsed: boolean;
  onToggle: () => void;
  onOpen: (id: string) => void;
}

/** Uma classe: ícone, nome, botão de recolher, fatia do patrimônio e quanto vale; embaixo, os ativos dela. */
function Group({ group, netWorth, isCollapsed, onToggle, onOpen }: GroupProps) {
  const name = CLASS_INFO[group.assetClass].label;
  const Icon = CLASS_ICONS[group.assetClass];
  return (
    <section className="border-t border-line pt-2 first:border-t-0">
      <h3 className="flex min-h-11 items-center gap-2 text-[14px] font-semibold text-muted">
        <Icon className="h-[18px] w-[18px] flex-none" aria-hidden />
        {/* Quebra em vez de cortar: "Fundos imobiliários" não cabe numa linha em todo card. */}
        <span className="min-w-0 leading-tight text-ink">{name}</span>
        <FoldButton isCollapsed={isCollapsed} subject={name} count={group.positions.length} unit={["ativo", "ativos"]} onToggle={onToggle} />
        <span className="flex-1" />
        <span className="money flex-none font-medium">{formatShareExact(netWorth > 0 ? group.value / netWorth : 0)}</span>
        <span className="money min-w-[5.5rem] flex-none text-right text-ink">{formatCurrencyBRL(group.value)}</span>
      </h3>
      <FoldPanel isCollapsed={isCollapsed}>
        <ul>
          {[...group.positions]
            .sort((a, b) => b.value - a.value)
            .map((position) => (
              <PositionRow key={position.asset.id} position={position} onOpen={onOpen} />
            ))}
        </ul>
      </FoldPanel>
    </section>
  );
}

interface AssetTableProps {
  summary: AssetSummary;
  netWorth: number;
  onOpen: (id: string) => void;
}

/** Os ativos com posição separados por classe (em cada uma, do que mais vale para o que menos vale) e o total. */
export function AssetTable({ summary, netWorth, onOpen }: AssetTableProps) {
  // Classes recolhidas: só da tela, não é guardado (volta tudo aberto ao recarregar).
  const [collapsed, setCollapsed] = useState<ReadonlySet<AssetGroup["assetClass"]>>(new Set());
  const toggle = (assetClass: AssetGroup["assetClass"]) =>
    setCollapsed((current) => {
      const next = new Set(current);
      if (!next.delete(assetClass)) next.add(assetClass);
      return next;
    });
  const { invested, value, gain } = summary;
  const gainShare = invested > 0 ? gain / invested : 0;
  return (
    <div>
      <div aria-hidden className={cn(ROW_GRID, "hidden pb-2.5 text-[13px] text-muted @4xl:grid")}>
        <span>Ativo</span>
        <span>Quantidade e preço médio</span>
        <span className="text-right">Vale hoje</span>
        <span className="text-right">Resultado</span>
        <span className="text-right">Em %</span>
        <span className="text-center">−50% a +50%</span>
      </div>
      {summary.groups.map((group) => (
        <Group
          key={group.assetClass}
          group={group}
          netWorth={netWorth}
          isCollapsed={collapsed.has(group.assetClass)}
          onToggle={() => toggle(group.assetClass)}
          onOpen={onOpen}
        />
      ))}
      <div className={cn(ROW_GRID, "border-t-2 border-ink pt-4 text-[15px] font-bold text-ink")}>
        <span className="flex flex-col">
          Total em ativos
          <span className="money text-[12.5px] font-medium text-muted @4xl:hidden">Pagou {formatCurrencyBRL(invested)}</span>
        </span>
        <span className="money hidden @4xl:block">Pagou {formatCurrencyBRL(invested)}</span>
        <span className="text-right">
          <span className="money block">{formatCurrencyBRL(value)}</span>
          <span className={cn("money block text-[12.5px] @4xl:hidden", toneOf(gain))}>
            {formatSigned(gain)} · {formatChange(gainShare)}
          </span>
        </span>
        <span className={cn("money hidden text-right @4xl:block", toneOf(gain))}>{formatSigned(gain)}</span>
        <span className={cn("money hidden text-right @4xl:block", toneOf(gain))}>{formatChange(gainShare)}</span>
      </div>
    </div>
  );
}
