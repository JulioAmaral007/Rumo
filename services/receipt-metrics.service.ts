/**
 * As métricas das notas fiscais lidas: onde o dinheiro do mercado foi, quais produtos pesam e como os preços andaram.
 * Tudo calculado na hora; nada disso é guardado.
 */
import { daysBetweenDates, shiftMonth } from "@/lib/month";
import { round2 } from "@/lib/utils";
import type { House, HouseReceipt, HousePurchase } from "@/types/house";
import type { MonthKey } from "@/types/month";

import { getInvoiceMonth } from "./house-summary.service";
import { normalizeProductName } from "./product-group.service";
import { getReceiptMonths } from "./receipt-months.service";

const MONEY_TOLERANCE = 0.005;
/** Quantos itens e preços o cartão mostra: o resto é ruído numa nota de 40 linhas. */
const TOP_ITEMS = 8;
const TOP_CHANGES = 6;

/** A nota já lida, pela chave de acesso. Sem chave não há como saber: nenhuma. */
export function findReceiptByKey(receipts: HouseReceipt[], accessKey: string | null): HouseReceipt | undefined {
  if (!accessKey) return undefined;
  return receipts.find((receipt) => receipt.accessKey === accessKey);
}

/** Quantos dias antes ou depois da nota uma compra lançada à mão ainda pode ser a mesma. */
const LINK_MAX_DAYS = 2;
/** A diferença de valor aceita: arredondado, ou digitado antes do desconto. O maior dos dois. */
const LINK_MAX_SHARE = 0.05;
const LINK_MIN_AMOUNT = 5;
/** Teto da diferença, em fatia da nota: em nota pequena os R$ 5 sozinhos aceitariam uma compra de metade do valor. */
const LINK_CAP_SHARE = 0.2;
const MAX_LINK_CANDIDATES = 3;

export interface LinkCandidate {
  purchase: HousePurchase;
  /** Mesmo dia e mesmo valor: com certeza é a mesma compra. */
  isExact: boolean;
}

/**
 * As compras de mercado ou carne já lançadas à mão que podem ser a da nota: até 2 dias de diferença e valor perto, à
 * vista e ainda sem nota. A pessoa escolhe; ligar em vez de criar outra compra evita contar o mercado duas vezes na
 * fatura (e cada um pagar a mais). A mais parecida vem primeiro.
 */
export function findLinkCandidates(house: House, receipt: Pick<HouseReceipt, "date" | "total">): LinkCandidate[] {
  const linked = new Set(house.receipts.map((item) => item.purchaseId));
  const maxDifference = Math.min(Math.max(LINK_MIN_AMOUNT, receipt.total * LINK_MAX_SHARE), receipt.total * LINK_CAP_SHARE);
  return house.purchases
    .filter(
      (purchase) =>
        (purchase.category === "market" || purchase.category === "meat") &&
        purchase.installments === 1 &&
        !linked.has(purchase.id) &&
        Math.abs(daysBetweenDates(receipt.date, purchase.date)) <= LINK_MAX_DAYS &&
        Math.abs(purchase.amount - receipt.total) <= maxDifference + MONEY_TOLERANCE
    )
    .map((purchase) => ({
      purchase,
      days: Math.abs(daysBetweenDates(receipt.date, purchase.date)),
      difference: Math.abs(purchase.amount - receipt.total),
    }))
    .sort((a, b) => a.days - b.days || a.difference - b.difference)
    .slice(0, MAX_LINK_CANDIDATES)
    .map(({ purchase, days, difference }) => ({ purchase, isExact: days === 0 && difference < MONEY_TOLERANCE }));
}

export interface StoreStat {
  /** A raiz do CNPJ (a empresa), ou o nome quando a nota não traz CNPJ. */
  key: string;
  /** O nome da nota mais recente. */
  name: string;
  /** Quantas lojas (CNPJs) da mesma rede apareceram. */
  branches: number;
  visits: number;
  spent: number;
  averageTicket: number;
  /** As faturas das notas desse mercado. */
  months: MonthKey[];
}

export interface ItemStat {
  key: string;
  name: string;
  /** O mercado, só quando a lista tem outro produto com o mesmo nome: sem ele os dois parecem repetidos. */
  storeName: string | null;
  unit: string;
  /** Em quantas notas apareceu. */
  times: number;
  /** As faturas dessas notas. */
  months: MonthKey[];
  quantity: number;
  spent: number;
  /** Quanto custou, em média, cada unidade (ou quilo). */
  averagePrice: number;
  /** A parte do gasto das notas do período. */
  share: number;
}

export interface PriceChange {
  key: string;
  name: string;
  unit: string;
  from: { date: string; price: number };
  to: { date: string; price: number };
  /** 0,1 é 10% mais caro. */
  change: number;
}

export interface ReceiptStats {
  receipts: number;
  spent: number;
  itemLines: number;
  averageTicket: number;
  stores: StoreStat[];
  topItems: ItemStat[];
  priceChanges: PriceChange[];
}

/** Os 8 primeiros dígitos do CNPJ identificam a empresa; os outros, a filial. */
const CNPJ_ROOT_DIGITS = 8;

/** Palavras que não dizem qual é o mercado. */
const GENERIC_STORE_WORDS = new Set(["supermercado", "supermercados", "mercado", "atacadista", "atacado", "comercio"]);

/** A primeira palavra própria do nome: "Giassi Supermercados" e "Supermercado Giassi" são "giassi". */
function storeBrand(name: string): string {
  const words = normalizeProductName(name).split(" ");
  return words.find((word) => !GENERIC_STORE_WORDS.has(word)) ?? words[0] ?? "";
}

/**
 * O mercado: filiais têm CNPJs diferentes com a mesma raiz, o mesmo nome e os mesmos códigos de produto, então contam
 * como um só. A raiz sozinha não basta: um grupo tem mais de uma bandeira com preços diferentes (Giassi e Combo), por
 * isso o nome entra junto. Sem CNPJ, vale o nome.
 */
export function storeKey(receipt: Pick<HouseReceipt, "storeCnpj" | "storeName">): string {
  const digits = receipt.storeCnpj.replace(/\D/g, "");
  return digits.length >= CNPJ_ROOT_DIGITS
    ? `${digits.slice(0, CNPJ_ROOT_DIGITS)}|${storeBrand(receipt.storeName)}`
    : receipt.storeName;
}

/** O produto é da rede: o código interno de uma não diz nada na outra. Sem código, vale o nome. */
export function productKey(receipt: HouseReceipt, item: HouseReceipt["items"][number]): string {
  return `${storeKey(receipt)}|${item.code || item.name}`;
}

interface Purchased {
  name: string;
  storeName: string;
  unit: string;
  quantity: number;
  spent: number;
  /** Uma entrada por nota, para o preço de cada ida ao mercado. */
  visits: { date: string; quantity: number; spent: number }[];
}

/** As notas das últimas `count` faturas, até a do mês na tela, da mais antiga para a mais nova. */
export function getPeriodReceipts(house: House, month: MonthKey, count: number): HouseReceipt[] {
  const first = shiftMonth(month, -(count - 1));
  return house.receipts
    .filter((receipt) => {
      const invoice = getInvoiceMonth(receipt.date);
      return invoice >= first && invoice <= month;
    })
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function getReceiptStats(house: House, month: MonthKey, count: number): ReceiptStats {
  const receipts = getPeriodReceipts(house, month, count);

  const stores = new Map<string, Omit<StoreStat, "branches" | "months"> & { cnpjs: Set<string>; dates: string[] }>();
  const products = new Map<string, Purchased>();
  let spent = 0;
  let itemLines = 0;
  let itemsSpent = 0;

  for (const receipt of receipts) {
    spent += receipt.total;
    const key = storeKey(receipt);
    const store = stores.get(key) ?? { key, name: receipt.storeName, visits: 0, spent: 0, averageTicket: 0, cnpjs: new Set(), dates: [] };
    // As notas vêm em ordem de data: fica o nome da mais recente.
    store.name = receipt.storeName;
    store.visits += 1;
    store.spent += receipt.total;
    store.cnpjs.add(receipt.storeCnpj || receipt.storeName);
    store.dates.push(receipt.date);
    stores.set(key, store);

    // Duas linhas do mesmo produto na mesma nota contam como uma ida. Vendido por quilo e por unidade são dois produtos: o
    // preço de um não se compara com o do outro.
    const thisReceipt = new Map<string, { name: string; unit: string; quantity: number; spent: number }>();
    for (const item of receipt.items) {
      itemLines += 1;
      itemsSpent += item.total;
      const key = `${productKey(receipt, item)}|${item.unit}`;
      const line = thisReceipt.get(key) ?? { name: item.name, unit: item.unit, quantity: 0, spent: 0 };
      line.quantity += item.quantity;
      line.spent += item.total;
      thisReceipt.set(key, line);
    }
    for (const [key, line] of thisReceipt) {
      const product = products.get(key) ?? { quantity: 0, spent: 0, visits: [] };
      // Vale o nome da nota mais recente.
      products.set(key, {
        name: line.name,
        storeName: receipt.storeName,
        unit: line.unit,
        quantity: product.quantity + line.quantity,
        spent: product.spent + line.spent,
        visits: [...product.visits, { date: receipt.date, quantity: line.quantity, spent: line.spent }],
      });
    }
  }

  const heaviest = [...products.entries()]
    .map(([key, product]) => ({
      key,
      name: product.name,
      storeName: product.storeName,
      unit: product.unit,
      times: product.visits.length,
      months: getReceiptMonths(product.visits.map((visit) => visit.date)),
      quantity: Math.round(product.quantity * 1000) / 1000,
      spent: round2(product.spent),
      averagePrice: product.quantity > 0 ? round2(product.spent / product.quantity) : 0,
      share: itemsSpent > 0 ? product.spent / itemsSpent : 0,
    }))
    .sort((a, b) => b.spent - a.spent || a.name.localeCompare(b.name))
    .slice(0, TOP_ITEMS);
  const topItems = heaviest.map((item): ItemStat => ({
    ...item,
    storeName: heaviest.some((other) => other.storeName !== item.storeName && other.name === item.name) ? item.storeName : null,
  }));

  const priceChanges = [...products.entries()]
    .flatMap(([key, product]): PriceChange[] => {
      const priced = product.visits.filter((visit) => visit.quantity > 0);
      const start = priced[0];
      const end = priced.at(-1);
      // Só há o que comparar com duas idas em dias diferentes.
      if (!start || !end || start.date === end.date) return [];
      const from = start.spent / start.quantity;
      const to = end.spent / end.quantity;
      if (from <= 0 || round2(from) === round2(to)) return [];
      return [
        {
          key,
          name: product.name,
          unit: product.unit,
          from: { date: start.date, price: round2(from) },
          to: { date: end.date, price: round2(to) },
          change: (to - from) / from,
        },
      ];
    })
    .sort((a, b) => Math.abs(b.change) - Math.abs(a.change))
    .slice(0, TOP_CHANGES);

  return {
    receipts: receipts.length,
    spent: round2(spent),
    itemLines,
    averageTicket: receipts.length > 0 ? round2(spent / receipts.length) : 0,
    stores: [...stores.values()]
      .map(({ cnpjs, dates, ...store }): StoreStat => ({
        ...store,
        branches: cnpjs.size,
        spent: round2(store.spent),
        averageTicket: round2(store.spent / store.visits),
        months: getReceiptMonths(dates),
      }))
      .sort((a, b) => b.spent - a.spent),
    topItems,
    priceChanges,
  };
}
