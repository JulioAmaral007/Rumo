import { cn, formatCurrencyBRL, round2 } from "@/lib/utils";
import type { AssetSummary } from "@/types/asset";
import { getGainOverInflation } from "@/services/economy.service";
import type { Inflation } from "@/types/economy";
import type { PortfolioSummary, YieldPoint } from "@/types/investment";

import { monthName } from "@/lib/month";

import { CLASS_INFO, formatShareExact } from "./asset-format";

/** Acima disto, os menores viram um bloco só ("Outros"): blocos de poucos pixels não se leem nem se tocam. */
const MAX_TILES = 12;
/** A partir de quantos blocos a linha passa a ter três. */
const DENSE_TILES = 9;
/** A altura do mapa a partir do tablet, em pixels: diz quais linhas são baixas demais para duas linhas de texto. */
const MAP_HEIGHT = 384;
const SHORT_ROW = 56;

interface Tile {
  key: string;
  /** `null` no bloco que junta os menores. */
  id: string | null;
  label: string;
  value: number;
  color: string;
}

/** Os ativos em blocos, da classe que mais pesa para a que menos pesa, e do maior para o menor dentro dela. */
function getTiles(summary: AssetSummary): Tile[] {
  const tiles = [...summary.groups]
    .sort((a, b) => b.value - a.value)
    .flatMap((group) =>
      [...group.positions]
        .sort((a, b) => b.value - a.value)
        .map<Tile>(({ asset, value }) => ({
          key: asset.id,
          id: asset.id,
          label: asset.ticker,
          value,
          color: CLASS_INFO[asset.assetClass].color,
        }))
    )
    .filter((tile) => tile.value > 0);
  if (tiles.length <= MAX_TILES) return tiles;

  const kept = new Set([...tiles].sort((a, b) => b.value - a.value).slice(0, MAX_TILES - 1));
  const rest = tiles.filter((tile) => !kept.has(tile));
  const value = round2(rest.reduce((sum, tile) => sum + tile.value, 0));
  return [
    ...tiles.filter((tile) => kept.has(tile)),
    { key: "rest", id: null, label: `Outros ${rest.length}`, value, color: "bg-asset-reserve" },
  ];
}

function getRows(tiles: Tile[]) {
  const size = tiles.length >= DENSE_TILES ? 3 : 2;
  return Array.from({ length: Math.ceil(tiles.length / size) }, (_, index) => {
    const row = tiles.slice(index * size, (index + 1) * size);
    return { tiles: row, value: round2(row.reduce((sum, tile) => sum + tile.value, 0)) };
  });
}

function AssetTile({ tile, isShort, onOpen }: { tile: Tile; isShort: boolean; onOpen: (id: string) => void }) {
  const { id, label, value, color } = tile;
  const className = cn(
    "flex min-w-[64px] basis-0 overflow-hidden rounded-lg text-left text-[12.5px] whitespace-nowrap motion-size",
    color,
    isShort ? "items-center justify-between gap-1.5 px-2.5" : "flex-col justify-between px-3 py-2.5"
  );
  const content = (
    <>
      <strong className="truncate text-[13px] font-bold">{label}</strong>
      <span className="money truncate">{formatCurrencyBRL(value)}</span>
    </>
  );
  if (id === null) {
    return (
      <div className={className} style={{ flexGrow: value }}>
        {content}
      </div>
    );
  }
  return (
    <button
      type="button"
      onClick={() => onOpen(id)}
      title={`${label}: ver e editar`}
      className={cn(className, "cursor-pointer transition-[filter] hover:brightness-95 focus-visible:-outline-offset-2")}
      style={{ flexGrow: value }}
    >
      {content}
      <span className="sr-only">, ver e editar</span>
    </button>
  );
}

/** ": R$ 700,00 acima da inflação prevista de 5,5%": quanto do rendimento é ganho de verdade. */
function describeRealGain(saved: number, netYield: number, inflation: Inflation | null): string {
  if (!inflation) return "";
  const gain = getGainOverInflation(saved, netYield, inflation.annualRate);
  const name = inflation.source === "forecast" ? "da inflação prevista" : "da inflação dos últimos 12 meses,";
  return `: ${formatCurrencyBRL(Math.abs(gain))} ${gain < 0 ? "abaixo" : "acima"} ${name} de ${formatShareExact(inflation.annualRate / 100)}`;
}

interface ReserveBlockProps {
  reserve: PortfolioSummary;
  /** Os próximos 12 meses, no último: o rendimento somado. */
  projection: YieldPoint | null;
  inflation: Inflation | null;
  share: number;
  onOpen: () => void;
}

function ReserveBlock({ reserve, projection, inflation, share, onOpen }: ReserveBlockProps) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex min-h-40 min-w-0 cursor-pointer flex-col justify-between gap-4 rounded-lg bg-asset-reserve px-[22px] py-5 text-left transition-[filter] hover:brightness-95 focus-visible:-outline-offset-2 sm:min-w-[200px] sm:basis-0"
      style={{ flexGrow: reserve.total }}
    >
      <span className="flex items-start justify-between gap-3 text-[17px] font-bold tracking-[-0.02em]">
        <span>Reserva de emergência</span>
        <span>{formatShareExact(share)}</span>
      </span>
      <span className="flex flex-col gap-1">
        <span className="money text-[clamp(25px,2.4vw,31px)] leading-none font-bold tracking-[-0.04em]">
          {formatCurrencyBRL(reserve.total)}
        </span>
        <span className="money text-[14px]">
          Rende {formatCurrencyBRL(reserve.monthYield)} brutos em {monthName(reserve.month)}, pelo CDI.
          {projection && projection.netAccumulatedYield > 0 &&
            ` Em 12 meses, sem novos depósitos, ${formatCurrencyBRL(projection.netAccumulatedYield)} já sem IR${describeRealGain(reserve.total, projection.netAccumulatedYield, inflation)}.`}
        </span>
      </span>
      <span className="sr-only">, ver e editar</span>
    </button>
  );
}

interface WealthTreemapProps {
  assets: AssetSummary;
  reserve: PortfolioSummary;
  projection: YieldPoint | null;
  /** O IPCA de 12 meses; `null` sem resposta do Banco Central. */
  inflation: Inflation | null;
  onOpenAsset: (id: string) => void;
  onOpenReserve: () => void;
}

/** O mapa do patrimônio: o tamanho de cada bloco é o valor. A reserva de um lado, um bloco por ativo do outro. */
export function WealthTreemap(props: WealthTreemapProps) {
  const { assets, reserve, projection, inflation, onOpenAsset, onOpenReserve } = props;
  const total = round2(assets.value + reserve.total);
  const rows = getRows(getTiles(assets));
  if (total <= 0) return null;

  return (
    <div className="flex flex-col gap-1 overflow-hidden rounded-[20px] text-on-asset sm:h-96 sm:flex-row">
      {reserve.total > 0 && (
        <ReserveBlock
          reserve={reserve}
          projection={projection}
          inflation={inflation}
          share={reserve.total / total}
          onOpen={onOpenReserve}
        />
      )}
      {rows.length > 0 && (
        <div className="flex h-[300px] min-w-0 flex-col gap-1 sm:h-auto sm:min-w-[220px] sm:basis-0" style={{ flexGrow: assets.value }}>
          {rows.map((row) => {
            const isShort = (row.value / assets.value) * MAP_HEIGHT < SHORT_ROW;
            return (
              <div key={row.tiles[0].key} className="flex min-h-9 basis-0 gap-1" style={{ flexGrow: row.value }}>
                {row.tiles.map((tile) => (
                  <AssetTile key={tile.key} tile={tile} isShort={isShort} onOpen={onOpenAsset} />
                ))}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
