/** Carteira de mercado: posição pelo preço médio, valor atual e proventos. */
import { monthName, shiftMonth } from "@/lib/month";
import { round2 } from "@/lib/utils";
import * as assetRepository from "@/repositories/asset.repository";
import { ASSET_CLASSES, type AssetInput, type ManualDividendInput, type OperationInput } from "@/schemas/asset.schema";
import type {
  Asset,
  AssetPosition,
  AssetSummary,
  DividendPayment,
  DividendSummary,
  Holding,
  Operation,
} from "@/types/asset";
import type { DividendEvent, Quote } from "@/types/market";
import type { MonthKey } from "@/types/month";

/** Frações do Tesouro têm duas casas; o resto da soma de decimais é lixo de ponto flutuante. */
const roundQuantity = (quantity: number) => Math.round(quantity * 1e6) / 1e6;

/** Por data; no mesmo dia, a compra vem antes da venda. */
export function sortOperations(operations: Operation[]): Operation[] {
  return [...operations].sort((a, b) => a.date.localeCompare(b.date) || a.type.localeCompare(b.type));
}

/** A posição no fim do dia `until` (ou depois de tudo). A venda tira do custo pelo preço médio. */
export function getHolding(operations: Operation[], until?: string): Holding {
  let quantity = 0;
  let cost = 0;
  for (const operation of sortOperations(operations)) {
    if (until !== undefined && operation.date > until) break;
    if (operation.type === "buy") {
      quantity = roundQuantity(quantity + operation.quantity);
      cost += operation.quantity * operation.price;
    } else {
      const average = quantity > 0 ? cost / quantity : 0;
      quantity = roundQuantity(quantity - operation.quantity);
      cost -= average * operation.quantity;
    }
    if (quantity <= 0) cost = 0;
  }
  return { quantity: Math.max(0, quantity), cost };
}

/** `false` se em alguma data se vendeu mais do que se tinha. */
export function isValidHistory(operations: Operation[]): boolean {
  let quantity = 0;
  return sortOperations(operations).every((operation) => {
    quantity = roundQuantity(quantity + (operation.type === "buy" ? operation.quantity : -operation.quantity));
    return quantity >= 0;
  });
}

function getPosition(asset: Asset, quote: Quote | undefined): AssetPosition | null {
  const { quantity, cost } = getHolding(asset.operations);
  if (quantity === 0) return null;

  const averagePrice = cost / quantity;
  const quoted = asset.assetClass !== "treasury" && quote?.price ? quote : null;
  const price = quoted?.price ?? asset.manualPrice?.price ?? averagePrice;
  const priceSource = quoted ? "quote" : asset.manualPrice ? "manual" : "cost";
  const invested = round2(cost);
  const value = round2(quantity * price);
  const gain = round2(value - invested);

  return {
    asset,
    quantity,
    averagePrice,
    invested,
    price,
    priceSource,
    quote: quoted,
    value,
    gain,
    gainShare: invested > 0 ? gain / invested : 0,
  };
}

const sum = <T>(items: T[], read: (item: T) => number) => round2(items.reduce((total, item) => total + read(item), 0));

/** A carteira como está hoje, com os preços de `quotes` (por ticker). */
export function summarizeAssets(assets: Asset[], quotes: ReadonlyMap<string, Quote>): AssetSummary {
  const positions: AssetPosition[] = [];
  const closed: Asset[] = [];
  for (const asset of assets) {
    const position = getPosition(asset, quotes.get(asset.ticker));
    if (position) positions.push(position);
    else closed.push(asset);
  }

  const groups = ASSET_CLASSES.flatMap((assetClass) => {
    const items = positions
      .filter((position) => position.asset.assetClass === assetClass)
      .sort((a, b) => b.value - a.value);
    if (items.length === 0) return [];
    return [
      {
        assetClass,
        positions: items,
        value: sum(items, (item) => item.value),
        invested: sum(items, (item) => item.invested),
      },
    ];
  });

  return {
    groups,
    closed: closed.sort((a, b) => a.ticker.localeCompare(b.ticker)),
    invested: sum(positions, (item) => item.invested),
    value: sum(positions, (item) => item.value),
    gain: sum(positions, (item) => item.gain),
    atCost: positions.filter((item) => item.priceSource === "cost").length,
  };
}

/**
 * O que cada ativo pagou (ou vai pagar): o valor por unidade vezes a quantidade que se tinha na data-com. O que foi
 * anotado à mão num mês substitui, naquele mês, o que a brapi informa do mesmo ativo.
 */
export function getDividendPayments(assets: Asset[], events: DividendEvent[], today: string): DividendPayment[] {
  return assets.flatMap((asset) => {
    const fetched = events.flatMap((event): DividendPayment[] => {
      const { symbol, label, rate, recordDate, paymentDate } = event;
      if (asset.assetClass === "treasury" || symbol !== asset.ticker || recordDate === null) return [];
      const { quantity } = getHolding(asset.operations, recordDate);
      const month = paymentDate?.slice(0, 7) ?? null;
      if (quantity === 0 || (month !== null && asset.manualDividends[month] !== undefined)) return [];
      return [
        {
          assetId: asset.id,
          ticker: asset.ticker,
          label,
          amount: round2(quantity * rate),
          detail: { quantity, rate, recordDate },
          paymentDate,
          month,
          upcoming: paymentDate === null || paymentDate > today,
        },
      ];
    });

    const typed = Object.entries(asset.manualDividends).map(
      ([month, amount]): DividendPayment => ({
        assetId: asset.id,
        ticker: asset.ticker,
        label: null,
        amount,
        detail: null,
        paymentDate: null,
        month,
        upcoming: month > today.slice(0, 7),
      })
    );

    return [...fetched, ...typed];
  });
}

const HISTORY_MONTHS = 12;

export function summarizeDividends(payments: DividendPayment[], month: MonthKey): DividendSummary {
  const total = (items: DividendPayment[], upcoming: boolean) =>
    sum(
      items.filter((payment) => payment.upcoming === upcoming),
      (payment) => payment.amount
    );

  const history = Array.from({ length: HISTORY_MONTHS }, (_, index) => {
    const key = shiftMonth(month, index - HISTORY_MONTHS + 1);
    const items = payments.filter((payment) => payment.month === key);
    return { month: key, received: total(items, false), upcoming: total(items, true) };
  });
  const ofMonth = payments
    .filter((payment) => payment.month === month)
    .sort((a, b) => (a.paymentDate ?? "").localeCompare(b.paymentDate ?? "") || b.amount - a.amount);

  return {
    month,
    payments: ofMonth,
    received: total(ofMonth, false),
    upcoming: total(ofMonth, true),
    history,
    historyReceived: sum(history, (item) => item.received),
    announced: total(payments, true),
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Gravações

/** Uma regra que a pessoa precisa saber qual foi: a mensagem vai para a tela. */
export class AssetRuleError extends Error {}

const OVERSOLD = "A venda passa da quantidade que você tinha naquela data.";

function findAsset(id: string): Asset {
  const asset = assetRepository.readAssets().find((item) => item.id === id);
  if (!asset) throw new Error("Ativo não encontrado");
  return asset;
}

async function saveOperations(asset: Asset, operations: Operation[]): Promise<void> {
  if (!isValidHistory(operations)) throw new AssetRuleError(OVERSOLD);
  await assetRepository.saveAsset({ ...asset, operations: sortOperations(operations) });
}

/** Um código que já está na carteira ganha a operação, em vez de virar outro ativo. */
export async function addAsset({ assetClass, ticker, operation }: AssetInput): Promise<void> {
  const same = assetRepository
    .readAssets()
    .find((item) => item.ticker.toLocaleLowerCase() === ticker.toLocaleLowerCase());
  if (same && same.assetClass !== assetClass) {
    throw new AssetRuleError(`${same.ticker} já está na carteira em outra categoria.`);
  }

  const entry = { ...operation, id: crypto.randomUUID() };
  const asset = same ?? {
    id: crypto.randomUUID(),
    assetClass,
    ticker,
    operations: [],
    manualPrice: null,
    manualDividends: {},
  };
  await saveOperations(asset, [...asset.operations, entry]);
}

export async function addOperation(assetId: string, operation: OperationInput): Promise<void> {
  const asset = findAsset(assetId);
  await saveOperations(asset, [...asset.operations, { ...operation, id: crypto.randomUUID() }]);
}

export async function removeOperation(assetId: string, operationId: string): Promise<void> {
  const asset = findAsset(assetId);
  const operations = asset.operations.filter((item) => item.id !== operationId);
  if (operations.length === 0) throw new AssetRuleError("Para apagar a única operação, exclua o ativo.");
  await saveOperations(asset, operations);
}

/** `price` nulo volta a usar a cotação (ou o preço médio). */
export async function setManualPrice(assetId: string, price: number | null, date: string): Promise<void> {
  const asset = findAsset(assetId);
  await assetRepository.saveAsset({ ...asset, manualPrice: price === null ? null : { price, date } });
}

export async function setManualDividend({ assetId, month, amount }: ManualDividendInput): Promise<void> {
  const asset = findAsset(assetId);
  const manualDividends = { ...asset.manualDividends };
  if (amount > 0) manualDividends[month] = amount;
  else if (manualDividends[month] === undefined) {
    throw new AssetRuleError(`Não há provento anotado em ${monthName(month)} para apagar.`);
  } else delete manualDividends[month];
  await assetRepository.saveAsset({ ...asset, manualDividends });
}

/** Devolve o registro, para o "Desfazer". */
export async function deleteAsset(id: string): Promise<Asset> {
  const removed = findAsset(id);
  await assetRepository.deleteAsset(id);
  return removed;
}

export async function restoreAsset(asset: Asset): Promise<void> {
  await assetRepository.saveAsset(asset);
}
