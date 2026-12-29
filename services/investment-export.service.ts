/** Os investimentos em planilha: a posição de hoje e o histórico de compras e vendas. */
import { toCsv, type CsvCell } from "@/lib/csv";
import { isDateValue, toDateInputValue } from "@/lib/month";
import { round2 } from "@/lib/utils";
import type { Asset, AssetPosition, AssetSummary, PriceSource } from "@/types/asset";
import type { PortfolioSummary } from "@/types/investment";

/** O nome da categoria como a tela mostra; quem chama é que sabe os rótulos. */
type DescribeClass = (asset: Pick<Asset, "assetClass" | "internationalKind">) => string;

const RESERVE_CLASS = "Reserva de emergência";

const PRICE_SOURCE_LABELS: Record<PriceSource, string> = {
  quote: "Cotação",
  manual: "Digitado",
  cost: "Sem preço atual (preço médio)",
};

const OPERATION_LABELS = { buy: "Compra", sell: "Venda" } as const;

const POSITION_HEADER = [
  "Categoria",
  "Ativo",
  "Quantidade",
  "Preço médio (R$)",
  "Preço atual (R$)",
  "Origem do preço",
  "Data do preço",
  "Investido (R$)",
  "Valor atual (R$)",
  "Resultado (R$)",
  "Resultado (%)",
];

const OPERATIONS_HEADER = [
  "Data",
  "Categoria",
  "Ativo",
  "Operação",
  "Quantidade",
  "Preço unitário (R$)",
  "Total (R$)",
];

/** "2026-12-08" → "08/12/2026". */
const formatDate = (date: string) => date.split("-").reverse().join("/");

function getPriceDate({ priceSource, quote, asset }: AssetPosition): string | null {
  if (priceSource === "manual") return asset.manualPrice ? formatDate(asset.manualPrice.date) : null;
  if (!quote?.time) return null;
  // O Tesouro informa só o dia: lido como instante, cairia na véspera.
  if (isDateValue(quote.time)) return formatDate(quote.time);
  const date = new Date(quote.time);
  return Number.isNaN(date.getTime()) ? null : formatDate(toDateInputValue(date));
}

function toPositionRow(position: AssetPosition, describeClass: DescribeClass): CsvCell[] {
  // Sem preço atual não há resultado a mostrar: um zero pareceria um ativo que não andou.
  const hasPrice = position.priceSource !== "cost";
  return [
    describeClass(position.asset),
    position.asset.ticker,
    position.quantity,
    position.averagePrice,
    position.price,
    PRICE_SOURCE_LABELS[position.priceSource],
    getPriceDate(position),
    position.invested,
    position.value,
    hasPrice ? position.gain : null,
    hasPrice ? round2(position.gainShare * 100) : null,
  ];
}

/** Os ativos em carteira e a reserva. Da reserva só há o saldo, estimado pelo CDI. */
export function buildPositionCsv(assets: AssetSummary, reserve: PortfolioSummary, describeClass: DescribeClass): string {
  const assetRows = assets.groups.flatMap((group) =>
    group.positions.map((position) => toPositionRow(position, describeClass))
  );
  const reserveRows = reserve.positions.map(({ investment, balance }): CsvCell[] => [
    RESERVE_CLASS,
    investment.name,
    null,
    null,
    null,
    "Estimado pelo CDI",
    null,
    null,
    balance,
    null,
    null,
  ]);
  return toCsv([POSITION_HEADER, ...assetRows, ...reserveRows]);
}

/** Todas as compras e vendas, da mais antiga à mais nova, inclusive do que já foi todo vendido. */
export function buildOperationsCsv(assets: Asset[], describeClass: DescribeClass): string {
  const rows = assets
    .flatMap((asset) => asset.operations.map((operation) => ({ asset, operation })))
    .sort(
      (a, b) =>
        a.operation.date.localeCompare(b.operation.date) ||
        a.asset.ticker.localeCompare(b.asset.ticker) ||
        a.operation.type.localeCompare(b.operation.type)
    )
    .map(({ asset, operation }): CsvCell[] => [
      formatDate(operation.date),
      describeClass(asset),
      asset.ticker,
      OPERATION_LABELS[operation.type],
      operation.quantity,
      operation.price,
      round2(operation.quantity * operation.price),
    ]);
  return toCsv([OPERATIONS_HEADER, ...rows]);
}
