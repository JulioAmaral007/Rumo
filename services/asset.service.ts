/** Carteira de mercado: posição pelo preço médio, valor atual e proventos. */
import { addDaysToDate, monthName, monthsBetween, shiftMonth } from "@/lib/month";
import { ceilCents, round2 } from "@/lib/utils";
import * as assetRepository from "@/repositories/asset.repository";
import {
  ASSET_CLASSES,
  hasFetchedDividends,
  isManualClass,
  type AssetInput,
  type ManualDividendInput,
  type OperationInput,
} from "@/schemas/asset.schema";
import type {
  AllocationCheck,
  AllocationFix,
  Asset,
  AssetClass,
  AssetPosition,
  AssetSummary,
  Concentration,
  ContributionSummary,
  DividendPayment,
  DividendSummary,
  FetchedDividend,
  Holding,
  Operation,
  OperationPreview,
  OutdatedPrices,
  WealthPreview,
} from "@/types/asset";
import type { DividendEvent, Quote } from "@/types/market";
import type { MonthKey } from "@/types/month";

/** Frações do Tesouro têm duas casas; o resto da soma de decimais é lixo de ponto flutuante. */
/** Oito casas, como as corretoras de cripto: com menos, uma fração pequena de Bitcoin perdia valor na conta. */
const QUANTITY_SCALE = 1e8;
const roundQuantity = (quantity: number) => Math.round(quantity * QUANTITY_SCALE) / QUANTITY_SCALE;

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

/** A data da compra que abriu a posição de hoje: vender tudo e comprar de novo recomeça a contagem. `null` sem posição. */
export function getPositionStart(operations: Operation[]): string | null {
  let quantity = 0;
  let start: string | null = null;
  for (const operation of sortOperations(operations)) {
    if (operation.type === "buy") {
      if (quantity <= 0) start = operation.date;
      quantity = roundQuantity(quantity + operation.quantity);
    } else {
      quantity = roundQuantity(quantity - operation.quantity);
    }
  }
  return quantity > 0 ? start : null;
}

/** `false` se em alguma data se vendeu mais do que se tinha. */
function isValidHistory(operations: Operation[]): boolean {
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
  const quoted = !isManualClass(asset.assetClass) && quote?.price ? quote : null;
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
 * anotado à mão num mês substitui, naquele mês, o que a B3 informa do mesmo ativo.
 */
export function getDividendPayments(assets: Asset[], events: DividendEvent[], today: string): DividendPayment[] {
  return assets.flatMap((asset) => {
    const fetched = events.flatMap((event): DividendPayment[] => {
      const { symbol, label, rate, recordDate, paymentDate } = event;
      if (!hasFetchedDividends(asset.assetClass) || symbol !== asset.ticker || recordDate === null) return [];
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

/**
 * O que a B3 diz que `asset` paga em `month` (pela quantidade na data-com), sem olhar o que foi anotado à mão:
 * serve de referência para quem vai anotar. `null` se não há pagamento informado para o mês.
 */
export function getFetchedDividend(asset: Asset, events: DividendEvent[], month: MonthKey): FetchedDividend | null {
  if (!hasFetchedDividends(asset.assetClass)) return null;
  const parts = events.flatMap(({ symbol, rate, recordDate, paymentDate }) => {
    if (symbol !== asset.ticker || recordDate === null || paymentDate?.slice(0, 7) !== month) return [];
    const { quantity } = getHolding(asset.operations, recordDate);
    return quantity > 0 ? [{ quantity, rate }] : [];
  });
  if (parts.length === 0) return null;
  return { amount: sum(parts, (part) => part.quantity * part.rate), parts };
}

/**
 * O que uma operação nova faria na posição, com o preço atual de hoje: preço médio, investido e resultado antes e
 * depois. A venda tira do custo pelo preço médio da data, e o que sobra dela é o resultado realizado.
 */
export function previewOperation(
  operations: Operation[],
  operation: Pick<Operation, "type" | "date" | "quantity" | "price">,
  currentPrice: number
): OperationPreview {
  const next = [...operations, { id: "preview", ...operation }];
  const before = getHolding(operations);
  const after = getHolding(next);
  const averageAt = (holding: Holding) => (holding.quantity > 0 ? holding.cost / holding.quantity : 0);
  const gain = (holding: Holding) => round2(holding.quantity * currentPrice - holding.cost);
  const share = (holding: Holding) => (holding.cost > 0 ? gain(holding) / holding.cost : 0);
  const atDate = getHolding(operations, operation.date);

  return {
    total: round2(operation.quantity * operation.price),
    quantityBefore: before.quantity,
    quantityAfter: after.quantity,
    averageBefore: averageAt(before),
    averageAfter: averageAt(after),
    investedBefore: round2(before.cost),
    investedAfter: round2(after.cost),
    gainBefore: gain(before),
    gainAfter: gain(after),
    gainShareBefore: share(before),
    gainShareAfter: share(after),
    realized: operation.type === "sell" ? round2((operation.price - averageAt(atDate)) * operation.quantity) : 0,
    isValid: isValidHistory(next),
  };
}

/** O patrimônio depois de uma compra de `total`, e quanto a classe passa a pesar nele. */
export function previewWealth(classValue: number, netWorth: number, total: number): WealthPreview {
  const netWorthAfter = round2(netWorth + total);
  return {
    netWorthBefore: netWorth,
    netWorthAfter,
    classShareBefore: netWorth > 0 ? classValue / netWorth : 0,
    classShareAfter: netWorthAfter > 0 ? (classValue + total) / netWorthAfter : 0,
  };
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

const CONTRIBUTION_MONTHS = 12;

/**
 * Quanto se comprou por mês nos 12 meses até `month`, de todas as operações de todos os ativos. É o ritmo de
 * aporte: o que o dinheiro guardado recebeu não entra, porque ali só se anota o saldo. A média desconta as vendas:
 * comprar um ativo com o dinheiro da venda de outro não é dinheiro novo.
 */
export function summarizeContributions(assets: Asset[], month: MonthKey): ContributionSummary {
  const bought = new Map<MonthKey, number>();
  const sold = new Map<MonthKey, number>();
  let first: MonthKey | null = null;

  for (const asset of assets) {
    for (const operation of asset.operations) {
      const key = operation.date.slice(0, 7);
      const target = operation.type === "buy" ? bought : sold;
      target.set(key, (target.get(key) ?? 0) + operation.quantity * operation.price);
      if (first === null || key < first) first = key;
    }
  }

  const history = Array.from({ length: CONTRIBUTION_MONTHS }, (_, index) => {
    const key = shiftMonth(month, index - CONTRIBUTION_MONTHS + 1);
    return { month: key, bought: round2(bought.get(key) ?? 0), sold: round2(sold.get(key) ?? 0) };
  });
  const total = sum(history, (item) => item.bought);
  const newMoney = Math.max(0, total - sum(history, (item) => item.sold));

  // Antes da primeira operação não havia o que aportar: esses meses não puxam a média para baixo.
  const windowStart = history[0].month;
  const from = first !== null && first > windowStart ? first : windowStart;
  const activeMonths = first === null || first > month ? 0 : monthsBetween(from, month) + 1;

  let streak = 0;
  for (let key = month; (bought.get(key) ?? 0) > 0; key = shiftMonth(key, -1)) streak++;

  return {
    month,
    history,
    total,
    average: activeMonths > 0 ? round2(newMoney / activeMonths) : 0,
    activeMonths,
    buyingMonths: history.filter((item) => item.bought > 0).length,
    streak,
  };
}

/** Uma posição que passa desta fatia do valor dos ativos acende o aviso de concentração. */
export const CONCENTRATION_SHARE = 0.3;
/** Com menos ativos que isto, um deles passa de 30% por conta da divisão (3 iguais são 33% cada): o aviso só incomodaria. */
const CONCENTRATION_MIN_POSITIONS = 4;

/**
 * O maior ativo de renda variável, se pesa demais. O Tesouro fica de fora do aviso: concentrar num título do
 * governo não é o risco que se quer apontar (ele entra no total da carteira). Cripto entra: é renda variável.
 */
export function getConcentration(summary: AssetSummary): Concentration | null {
  const positions = summary.groups.flatMap((group) => group.positions);
  if (positions.length < CONCENTRATION_MIN_POSITIONS || summary.value <= 0) return null;

  const top = positions
    .filter((position) => position.asset.assetClass !== "treasury")
    .sort((a, b) => b.value - a.value)[0];
  if (!top) return null;

  const share = top.value / summary.value;
  return share >= CONCENTRATION_SHARE ? { ticker: top.asset.ticker, share, value: top.value } : null;
}

/**
 * Os limites da carteira, definidos pelo dono (a base é o patrimônio todo: o valor dos ativos, Tesouro incluído, mais
 * o guardado a CDI). São regras pessoais fixas, não configuração: mudar um limite é mudar esta tabela.
 * Revistos em 2026-12-10, a pedido do dono: FIIs a 15% e cada FII a 5% (teto de novos aportes nesta fase), cada ação
 * a 5% e cripto a 2% (teto temporário). Nenhum deles é motivo para vender: passou, para de comprar e o aporte em outras
 * classes dilui. O piso dos internacionais é meta de aporte, não gatilho de venda.
 */
export const ALLOCATION_LIMITS = {
  stock: 0.3,
  fii: 0.15,
  international: 0.1,
  singleStock: 0.05,
  singleFii: 0.05,
  crypto: 0.02,
} as const;

/**
 * Ativos de ouro: ficam fora do piso dos internacionais (pedido do dono, 2026-12-10), que deve medir a
 * diversificação em empresas lá fora, não em metal. Seguem na classe deles no resto do app.
 */
export const GOLD_TICKERS: readonly string[] = ["GOLD11"];
const isGold = (ticker: string) => GOLD_TICKERS.includes(ticker.toLocaleUpperCase());

/** Folga da comparação: exatamente 30%, em centavos, pode sair da divisão como 0,30000000000000004. */
const SHARE_TOLERANCE = 1e-9;
const isOver = (share: number, limit: number) => share > limit + SHARE_TOLERANCE;
const isUnder = (share: number, limit: number) => share < limit - SHARE_TOLERANCE;
/**
 * Cada limite com onde a carteira está hoje e quanto aportar para cumpri-lo (vender não é sugerido). Sem ativos, não há
 * o que medir. Um teto sem nenhum ativo da classe está cumprido (0%); o piso dos internacionais, não. Os ETFs entram na
 * conta dos internacionais, menos os de ouro. `savings` é o guardado a CDI de hoje: só entra na base das frações, em
 * nenhuma classe.
 */
export function getAllocationChecks(summary: AssetSummary, savings = 0): AllocationCheck[] {
  // Só dinheiro guardado, sem posição aberta, não tem o que medir.
  if (summary.value <= 0) return [];

  const base = summary.value + Math.max(savings, 0);
  const shareOf = (value: number) => value / base;
  const positions = summary.groups.flatMap((group) => group.positions);
  const classValue = (assetClass: AssetClass) =>
    sum(positions.filter((position) => position.asset.assetClass === assetClass), (item) => item.value);

  // Pedido do dono: para o piso, ETF conta como internacional (a classe "ETF" segue separada no resto do app), e o
  // ouro fica de fora, dito pelo nome na linha do piso.
  const isInternationalLike = (position: (typeof positions)[number]) =>
    position.asset.assetClass === "international" || position.asset.assetClass === "etf";
  const gold = positions.filter((position) => isInternationalLike(position) && isGold(position.asset.ticker));
  const internationalValue = sum(
    positions.filter((position) => isInternationalLike(position) && !isGold(position.asset.ticker)),
    (item) => item.value
  );
  const international = shareOf(internationalValue);
  const isInternationalOk = !isUnder(international, ALLOCATION_LIMITS.international);

  // Para voltar a um teto sem vender: aportar `Z` em outro lugar até `value / (base + Z) = limit`. Reserva, Tesouro e
  // internacionais não têm teto, mas um aporte nos dois primeiros dilui os internacionais, e pode deixá-los abaixo do
  // piso. O ajuste sobe para o centavo de cima: arredondado para baixo, segui-lo ainda deixaria a carteira fora.
  const fixMax = (value: number, limit: number): AllocationFix => {
    const contribute = ceilCents(value / limit - base);
    const diluted = internationalValue / (base + contribute);
    return { contribute, reserveBreaksFloor: isUnder(diluted, ALLOCATION_LIMITS.international) };
  };
  // Para chegar a um piso: comprar `X` da classe até `(value + X) / (base + X) = limit`.
  const fixMin = (value: number, limit: number): AllocationFix => ({
    contribute: ceilCents((limit * base - value) / (1 - limit)),
    reserveBreaksFloor: false,
  });

  const maxOfClass = (id: "stock" | "fii" | "crypto", label: string, limit: number): AllocationCheck => {
    const value = classValue(id);
    const share = shareOf(value);
    const isOk = !isOver(share, limit);
    return {
      id,
      label,
      kind: "max",
      limit,
      share,
      isOk,
      offenders: [],
      excluded: [],
      fix: isOk ? null : fixMax(value, limit),
    };
  };

  // Um teto por ativo: quem passou aparece pelo nome; sem ativos da classe, a maior fatia é 0.
  const singleMax = (id: "single-stock" | "single-fii", assetClass: AssetClass, label: string, limit: number) => {
    const held = positions
      .filter((position) => position.asset.assetClass === assetClass)
      .map((position) => ({ ticker: position.asset.ticker, value: position.value, share: shareOf(position.value) }))
      .sort((a, b) => b.share - a.share);
    const offenders = held
      .filter((item) => isOver(item.share, limit))
      .map(({ ticker, share }) => ({ ticker, share }));
    const biggest = held[0];
    const check: AllocationCheck = {
      id,
      label,
      kind: "max",
      limit,
      share: biggest?.share ?? 0,
      isOk: offenders.length === 0,
      offenders,
      excluded: [],
      // O aporte que resolve o maior resolve todos.
      fix: biggest && offenders.length > 0 ? fixMax(biggest.value, limit) : null,
    };
    return check;
  };

  return [
    maxOfClass("stock", "Ações", ALLOCATION_LIMITS.stock),
    maxOfClass("fii", "Fundos imobiliários", ALLOCATION_LIMITS.fii),
    {
      id: "international",
      label: "Internacionais",
      kind: "min",
      limit: ALLOCATION_LIMITS.international,
      share: international,
      isOk: isInternationalOk,
      offenders: [],
      excluded: gold.map((position) => ({ ticker: position.asset.ticker, share: shareOf(position.value) })),
      fix: isInternationalOk ? null : fixMin(internationalValue, ALLOCATION_LIMITS.international),
    },
    singleMax("single-stock", "stock", "Cada ação", ALLOCATION_LIMITS.singleStock),
    singleMax("single-fii", "fii", "Cada FII", ALLOCATION_LIMITS.singleFii),
    maxOfClass("crypto", "Criptoativos", ALLOCATION_LIMITS.crypto),
  ];
}

/** Um preço digitado há mais tempo que isto é avisado junto dos limites. */
export const STALE_PRICE_DAYS = 30;

/** O que, na carteira, não está pelo preço de agora: os limites são medidos com esses valores mesmo assim. */
export function getOutdatedPrices(summary: AssetSummary, today: string): OutdatedPrices {
  const positions = summary.groups.flatMap((group) => group.positions);
  const oldest = addDaysToDate(today, -STALE_PRICE_DAYS);
  return {
    atCost: positions.filter((item) => item.priceSource === "cost").map((item) => item.asset.ticker),
    stale: positions
      .filter((item) => item.priceSource === "manual" && item.asset.manualPrice && item.asset.manualPrice.date < oldest)
      .map((item) => item.asset.ticker),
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
export async function addAsset({ assetClass, ticker, internationalKind, operation }: AssetInput): Promise<void> {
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
    internationalKind,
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
