/**
 * O que as notas fiscais dizem dos produtos: quanto vai em cada tipo, o que ficou mais caro desde a última compra,
 * onde cada produto sai mais barato e de que a comida de cada semana é feita. Calculado na hora, nada é guardado.
 */
import { round2 } from "@/lib/utils";
import type { HouseReceipt } from "@/types/house";
import type { MonthKey } from "@/types/month";

import type { HouseWeek } from "./house-summary.service";
import { classifyProduct, normalizeProductName, PRODUCT_GROUPS, type ProductGroup } from "./product-group.service";
import { productKey, storeKey } from "./receipt-metrics.service";
import { getReceiptMonths } from "./receipt-months.service";

/** Quanto o preço precisa subir desde a compra anterior para virar aviso (abaixo disso é arredondamento e promoção). */
export const PRICE_ALERT_THRESHOLD = 0.05;
const MAX_ALERTS = 5;
const MAX_COMPARED = 8;
const MIN_STORES_TO_COMPARE = 2;

export interface GroupShare {
  group: ProductGroup;
  spent: number;
  /** A parte do total dos itens lidos. */
  share: number;
}

export interface GroupStat extends GroupShare {
  /** Quantas linhas de nota caíram aqui. */
  lines: number;
  /** As faturas das notas com esse tipo. */
  months: MonthKey[];
  /** O produto que mais pesou no tipo. */
  top: { name: string; spent: number } | null;
}

interface GroupEntry {
  spent: number;
  lines: number;
  /** A data da nota de cada linha. */
  dates: string[];
  products: Map<string, { name: string; spent: number }>;
}

/** Os tipos de produto das notas, do que mais pesou para o que menos. Tipos sem gasto não aparecem. */
export function getGroupBreakdown(receipts: HouseReceipt[]): GroupStat[] {
  const groups = new Map<ProductGroup, GroupEntry>();
  let total = 0;

  for (const receipt of receipts) {
    for (const item of receipt.items) {
      const group = classifyProduct(item.name);
      const entry: GroupEntry = groups.get(group) ?? { spent: 0, lines: 0, dates: [], products: new Map() };
      entry.spent += item.total;
      entry.lines += 1;
      entry.dates.push(receipt.date);
      const key = productKey(receipt, item);
      const product = entry.products.get(key) ?? { name: item.name, spent: 0 };
      entry.products.set(key, { name: item.name, spent: product.spent + item.total });
      groups.set(group, entry);
      total += item.total;
    }
  }

  return PRODUCT_GROUPS.flatMap((group): GroupStat[] => {
    const entry = groups.get(group);
    if (!entry || entry.spent <= 0) return [];
    const top = [...entry.products.values()].sort((a, b) => b.spent - a.spent)[0];
    return [
      {
        group,
        spent: round2(entry.spent),
        share: total > 0 ? entry.spent / total : 0,
        lines: entry.lines,
        months: getReceiptMonths(entry.dates),
        top: top ? { name: top.name, spent: round2(top.spent) } : null,
      },
    ];
  }).sort((a, b) => b.spent - a.spent);
}

export interface WeekMix {
  /** O número da semana (`HouseWeek.number`). */
  number: number;
  /** Quanto da semana as notas explicam: a soma dos itens lidos. */
  covered: number;
  groups: GroupShare[];
}

/**
 * A comida de cada semana separada por tipo de produto. Só entram as semanas com nota; o que foi comprado sem nota
 * fica de fora (a diferença para `HouseWeek.spent` é o que as notas não explicam).
 */
export function getWeekMixes(receipts: HouseReceipt[], weeks: HouseWeek[]): WeekMix[] {
  return weeks.flatMap((week): WeekMix[] => {
    const inWeek = receipts.filter((receipt) => receipt.date >= week.start && receipt.date <= week.end);
    const groups = getGroupBreakdown(inWeek);
    if (groups.length === 0) return [];
    return [
      {
        number: week.number,
        covered: round2(groups.reduce((sum, group) => sum + group.spent, 0)),
        groups: groups.map(({ group, spent, share }) => ({ group, spent, share })),
      },
    ];
  });
}

export interface PriceAlert {
  key: string;
  name: string;
  unit: string;
  previous: { date: string; price: number };
  latest: { date: string; price: number };
  /** 0,1 é 10% mais caro que na compra anterior. */
  change: number;
}

interface Visit {
  date: string;
  unit: string;
  quantity: number;
  spent: number;
}

/** Cada produto, uma entrada por dia: duas notas do mesmo produto no mesmo dia somam. Em ordem de data. */
function collectVisits(receipts: HouseReceipt[]): Map<string, { name: string; visits: Visit[] }> {
  const products = new Map<string, { name: string; visits: Visit[] }>();
  for (const receipt of [...receipts].sort((a, b) => a.date.localeCompare(b.date))) {
    for (const item of receipt.items) {
      if (item.quantity <= 0) continue;
      const key = productKey(receipt, item);
      const product = products.get(key) ?? { name: item.name, visits: [] };
      product.name = item.name;
      const last = product.visits.at(-1);
      if (last && last.date === receipt.date) {
        last.quantity += item.quantity;
        last.spent += item.total;
      } else {
        product.visits.push({ date: receipt.date, unit: item.unit, quantity: item.quantity, spent: item.total });
      }
      products.set(key, product);
    }
  }
  return products;
}

/**
 * Os produtos que subiram desde a compra anterior no mesmo mercado (a última nota contra a que vem antes dela),
 * do que mais subiu para o que menos. Só conta se as duas compras usam a mesma unidade.
 */
export function getPriceAlerts(receipts: HouseReceipt[]): PriceAlert[] {
  return [...collectVisits(receipts).entries()]
    .flatMap(([key, product]): PriceAlert[] => {
      const latest = product.visits.at(-1);
      const previous = product.visits.at(-2);
      if (!latest || !previous || latest.unit !== previous.unit) return [];
      const from = previous.spent / previous.quantity;
      const to = latest.spent / latest.quantity;
      if (from <= 0) return [];
      const change = (to - from) / from;
      if (change < PRICE_ALERT_THRESHOLD) return [];
      return [
        {
          key,
          name: product.name,
          unit: latest.unit,
          previous: { date: previous.date, price: round2(from) },
          latest: { date: latest.date, price: round2(to) },
          change,
        },
      ];
    })
    .sort((a, b) => b.change - a.change)
    .slice(0, MAX_ALERTS);
}

export interface StorePrice {
  storeKey: string;
  storeName: string;
  /** O preço da unidade na última nota desse mercado. */
  price: number;
  date: string;
}

export interface ComparedProduct {
  name: string;
  unit: string;
  /** Do mais barato para o mais caro. */
  prices: StorePrice[];
  /** Quanto o mais caro custa a mais que o mais barato (0,2 é 20%). */
  spread: number;
}

export interface StoreRank {
  key: string;
  name: string;
  /** Em quantos dos produtos comparados foi o mais barato. */
  cheapest: number;
}

export interface StoreComparison {
  stores: StoreRank[];
  /** Quantos produtos aparecem em mais de um mercado com preço diferente. */
  compared: number;
  products: ComparedProduct[];
}

/**
 * Compara mercados pelo mesmo produto. O código do produto só vale dentro da rede, então aqui o que une dois
 * mercados é o **nome impresso na nota** (igual, sem acento nem caixa) e a unidade: marca e tamanho vêm no nome, por
 * isso é conservador, e um mesmo item com nomes diferentes nos dois mercados não entra. O preço é o da última nota.
 */
export function getStoreComparison(receipts: HouseReceipt[]): StoreComparison {
  // produto (nome + unidade) → mercado → última compra
  const byProduct = new Map<string, { name: string; unit: string; stores: Map<string, StorePrice> }>();
  const storeNames = new Map<string, string>();

  for (const receipt of [...receipts].sort((a, b) => a.date.localeCompare(b.date))) {
    const store = storeKey(receipt);
    storeNames.set(store, receipt.storeName);
    for (const item of receipt.items) {
      if (item.quantity <= 0 || item.total <= 0) continue;
      const key = `${normalizeProductName(item.name)}|${item.unit}`;
      const product = byProduct.get(key) ?? { name: item.name, unit: item.unit, stores: new Map() };
      product.stores.set(store, {
        storeKey: store,
        storeName: receipt.storeName,
        price: round2(item.total / item.quantity),
        date: receipt.date,
      });
      byProduct.set(key, product);
    }
  }

  const products = [...byProduct.values()]
    .filter((product) => product.stores.size >= MIN_STORES_TO_COMPARE)
    .flatMap((product): ComparedProduct[] => {
      const prices = [...product.stores.values()].sort((a, b) => a.price - b.price);
      const cheapest = prices[0];
      const dearest = prices.at(-1);
      if (!cheapest || !dearest || cheapest.price <= 0 || cheapest.price === dearest.price) return [];
      return [{ name: product.name, unit: product.unit, prices, spread: (dearest.price - cheapest.price) / cheapest.price }];
    })
    .sort((a, b) => b.spread - a.spread);

  const wins = new Map<string, number>();
  for (const product of products) {
    const winner = product.prices[0];
    if (winner) wins.set(winner.storeKey, (wins.get(winner.storeKey) ?? 0) + 1);
  }

  return {
    stores: [...storeNames.entries()]
      .map(([key, name]): StoreRank => ({ key, name, cheapest: wins.get(key) ?? 0 }))
      .filter((store) => products.some((product) => product.prices.some((price) => price.storeKey === store.key)))
      .sort((a, b) => b.cheapest - a.cheapest || a.name.localeCompare(b.name)),
    compared: products.length,
    products: products.slice(0, MAX_COMPARED),
  };
}
