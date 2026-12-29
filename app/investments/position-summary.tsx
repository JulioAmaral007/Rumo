import { dayMonthLabel } from "@/lib/month";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import * as assetService from "@/services/asset.service";
import type { AssetPosition } from "@/types/asset";
import type { QuoteSource } from "@/types/market";

import { formatChange, formatQuantity, formatReference, formatSigned } from "./asset-format";

/** "03/11/26". */
export const shortDate = (date: string) => `${dayMonthLabel(date)}/${date.slice(2, 4)}`;

const SOURCE_NAMES: Record<QuoteSource, string> = {
  brapi: "brapi",
  treasury: "resgate no Tesouro Direto",
  "mercado-bitcoin": "Mercado Bitcoin",
  coingecko: "CoinGecko",
};

function describePrice({ asset, priceSource, quote }: AssetPosition): string {
  if (priceSource === "manual" && asset.manualPrice) return `digitado em ${shortDate(asset.manualPrice.date)}`;
  if (priceSource === "cost") return "sem preço atual: vale o preço médio";
  const reference = formatReference(quote?.time ?? null);
  const source = SOURCE_NAMES[quote?.source ?? "brapi"];
  const change = quote?.changePercent ?? null;
  return [
    reference ? `${source}, referência ${reference}` : `${source}, sem data de referência`,
    change === null ? null : `${formatChange(change / 100)} no dia`,
  ]
    .filter(Boolean)
    .join(" · ");
}

/** "Compra em 29/11/26: 4 × R$ 95,38 = R$ 381,52." — a última operação, para lembrar o que se fez. */
function describeLastOperation({ asset }: AssetPosition): string | null {
  const last = assetService.sortOperations(asset.operations).at(-1);
  if (!last) return null;
  return `${last.type === "buy" ? "Compra" : "Venda"} em ${shortDate(last.date)}: ${formatQuantity(last.quantity)} × ${formatCurrencyBRL(last.price)} = ${formatCurrencyBRL(last.quantity * last.price)}.`;
}

interface FigureProps {
  label: string;
  children: React.ReactNode;
  className?: string;
}

function Figure({ label, children, className }: FigureProps) {
  return (
    <div className={cn("min-w-0", className)}>
      <dt className="text-[12.5px] text-muted">{label}</dt>
      <dd className="money text-[15px] font-semibold text-ink sm:text-[16px]">{children}</dd>
    </div>
  );
}

/** O ganho com o sinal escrito e a cor de apoio: a cor nunca fala sozinha. */
function Gain({ position }: { position: AssetPosition }) {
  return (
    <span className={position.gain < 0 ? "text-bad" : "text-good"}>
      {formatSigned(position.gain)} ({formatChange(position.gainShare)})
    </span>
  );
}

/**
 * A posição de hoje. No celular são quatro números (o que vale, o que rendeu, quanto tem e o preço médio contra o
 * atual); de `sm` em diante, os seis, em três colunas.
 */
export function PositionSummary({ position }: { position: AssetPosition }) {
  const resultLabel = position.gain < 0 ? "Perda" : "Ganho";
  const lastOperation = describeLastOperation(position);

  return (
    <section aria-label="Posição de hoje" className="rounded-[20px] bg-sunken p-4 sm:p-5">
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:hidden">
        <Figure label="Valor atual">{formatCurrencyBRL(position.value)}</Figure>
        <Figure label={resultLabel}>
          <Gain position={position} />
        </Figure>
        <Figure label="Quantidade">{formatQuantity(position.quantity)}</Figure>
        <Figure label="Preço médio · atual">
          {formatCurrencyBRL(position.averagePrice)} · {formatCurrencyBRL(position.price)}
        </Figure>
      </dl>

      <dl className="hidden grid-cols-3 gap-x-5 gap-y-4 sm:grid">
        <Figure label="Quantidade">{formatQuantity(position.quantity)}</Figure>
        <Figure label="Preço médio">{formatCurrencyBRL(position.averagePrice)}</Figure>
        <Figure label="Preço atual">{formatCurrencyBRL(position.price)}</Figure>
        <Figure label="Investido">{formatCurrencyBRL(position.invested)}</Figure>
        <Figure label="Valor atual">{formatCurrencyBRL(position.value)}</Figure>
        <Figure label={resultLabel}>
          <Gain position={position} />
        </Figure>
      </dl>

      <p className="mt-3 text-[12px] leading-relaxed text-muted">
        Preço atual: {describePrice(position)}.<span className="hidden sm:inline"> {lastOperation}</span>
      </p>
    </section>
  );
}
