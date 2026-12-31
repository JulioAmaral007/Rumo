import { useState } from "react";

import { cn, formatCurrencyBRL } from "@/lib/utils";
import { GOLD_TICKERS } from "@/services/asset.service";
import type { AssetGroup, AssetPosition, AssetSummary } from "@/types/asset";
import type { AssetResults, ResultTotal } from "@/types/portfolio-analysis";

import { CLASS_INFO, formatQuantity, formatShareExact, INTERNATIONAL_KIND_INFO } from "./asset-format";
import { CLASS_ICONS } from "./asset-icons";
import { NarrowDividends, NarrowResult, PriceCell, ResultCells, ROW_GRID, ShareCell } from "./asset-result-cells";
import { FoldButton, FoldPanel } from "./fold";
import { SoldAssets } from "./sold-assets";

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

interface RowProps {
  position: AssetPosition;
  /** O peso no patrimônio (ativos e reserva). */
  share: number;
  result: ResultTotal;
  isLoading: boolean;
  onOpen: (id: string) => void;
}

function PositionRow({ position, share, result, isLoading, onOpen }: RowProps) {
  const { asset, quantity, averagePrice, price, value, priceSource } = position;
  const hasPrice = priceSource !== "cost";
  const paid = `${formatQuantity(quantity)} × ${formatCurrencyBRL(averagePrice)}`;
  const detail = describeAsset(position);
  // Sem preço atual o aviso já está na linha: repetir o preço médio como se fosse o de hoje enganaria.
  const currentPrice = hasPrice ? `Preço atual ${formatCurrencyBRL(price)}` : null;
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
            <span className="text-[13px] leading-tight text-muted">
              {detail}
              <span className="@6xl:hidden">
                {detail && ", "}
                {formatShareExact(share)} do patrimônio
              </span>
            </span>
            <span className="money text-[12.5px] text-muted @4xl:hidden">{paid}</span>
            {currentPrice && <span className="money text-[12.5px] text-muted @4xl:hidden">{currentPrice}</span>}
            <NarrowDividends result={result} isLoading={isLoading} />
          </span>
        </span>

        <span className="money hidden text-[15px] text-ink @4xl:block">
          {paid}
          {currentPrice && <span className="block text-[12.5px] text-muted @5xl:hidden">{currentPrice}</span>}
        </span>
        <PriceCell price={price} hasPrice={hasPrice} />

        <span className="text-right">
          <span className="money block text-[15px] font-bold text-ink">{formatCurrencyBRL(value)}</span>
          {/* Estreito, o resultado fica embaixo do valor; na tabela larga ele tem colunas próprias. */}
          <NarrowResult result={result} hasPrice={hasPrice} isLoading={isLoading} />
        </span>
        <ShareCell share={share} />

        <ResultCells result={result} hasPrice={hasPrice} isLoading={isLoading} />
        <span className="sr-only">, ver e editar</span>
      </button>
    </li>
  );
}

interface GroupProps {
  group: AssetGroup;
  /** O patrimônio todo (ativos e reserva), para a fatia da classe. */
  netWorth: number;
  results: AssetResults;
  isLoading: boolean;
  isCollapsed: boolean;
  onToggle: () => void;
  onOpen: (id: string) => void;
}

/** Uma classe: ícone, nome, botão de recolher, fatia do patrimônio e quanto vale; embaixo, os ativos dela. */
function Group({ group, netWorth, results, isLoading, isCollapsed, onToggle, onOpen }: GroupProps) {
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
            .map((position) => {
              const result = results.byId.get(position.asset.id);
              return result ? (
                <PositionRow
                  key={position.asset.id}
                  position={position}
                  share={netWorth > 0 ? position.value / netWorth : 0}
                  result={result}
                  isLoading={isLoading}
                  onOpen={onOpen}
                />
              ) : null;
            })}
        </ul>
      </FoldPanel>
    </section>
  );
}

interface AssetTableProps {
  summary: AssetSummary;
  netWorth: number;
  results: AssetResults;
  /** Os proventos ainda não chegaram: sem eles o resultado ficaria pela metade. */
  isLoading: boolean;
  onOpen: (id: string) => void;
}

/**
 * Os ativos com posição separados por classe (em cada uma, do que mais vale para o que menos vale), o total e os vendidos.
 * O resultado de cada um soma o preço, as vendas e os proventos: todos juntos dão o "Lucro total" da carteira.
 */
export function AssetTable({ summary, netWorth, results, isLoading, onOpen }: AssetTableProps) {
  // Classes abertas: todas começam recolhidas. Só da tela, não é guardado (volta tudo fechado ao recarregar).
  const [expanded, setExpanded] = useState<ReadonlySet<AssetGroup["assetClass"]>>(new Set());
  const toggle = (assetClass: AssetGroup["assetClass"]) =>
    setExpanded((current) => {
      const next = new Set(current);
      if (!next.delete(assetClass)) next.add(assetClass);
      return next;
    });
  const { groups, closed, invested, value } = summary;
  return (
    <div>
      <div aria-hidden className={cn(ROW_GRID, "hidden pb-2.5 text-[13px] text-muted @4xl:grid")}>
        <span>Ativo</span>
        <span>Quantidade e preço médio</span>
        <span className="hidden text-right @5xl:block">Preço atual</span>
        <span className="text-right">Vale hoje</span>
        <span className="hidden text-right @6xl:block">% do patrimônio</span>
        <span className="text-right">No preço</span>
        <span className="text-right">Proventos</span>
        <span className="text-right">Resultado</span>
        <span className="text-right">Em %</span>
      </div>
      {groups.map((group) => (
        <Group
          key={group.assetClass}
          group={group}
          netWorth={netWorth}
          results={results}
          isLoading={isLoading}
          isCollapsed={!expanded.has(group.assetClass)}
          onToggle={() => toggle(group.assetClass)}
          onOpen={onOpen}
        />
      ))}
      {groups.length > 0 && (
        <div className={cn(ROW_GRID, "border-t-2 border-ink pt-4 text-[15px] font-bold text-ink", closed.length > 0 && "pb-5")}>
          <span className="flex flex-col">
            Total em ativos
            <span className="money text-[12.5px] font-medium text-muted @4xl:hidden">Pagou {formatCurrencyBRL(invested)}</span>
            <NarrowDividends result={results.open} isLoading={isLoading} />
          </span>
          <span className="money hidden @4xl:block">Pagou {formatCurrencyBRL(invested)}</span>
          <PriceCell />
          <span className="text-right">
            <span className="money block">{formatCurrencyBRL(value)}</span>
            <NarrowResult result={results.open} isLoading={isLoading} />
          </span>
          <ShareCell share={netWorth > 0 ? value / netWorth : 0} />
          <ResultCells result={results.open} isLoading={isLoading} />
        </div>
      )}
      {closed.length > 0 && <SoldAssets assets={closed} results={results} isLoading={isLoading} onOpen={onOpen} />}
    </div>
  );
}
