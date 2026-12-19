/**
 * A nota lida da foto pela IA: arrumar o que veio (números, textos, chave de acesso) num rascunho que a pessoa confere,
 * e o rascunho conferido na nota que o app guarda. Funções puras.
 */
import { isDateValue } from "@/lib/month";
import { round2 } from "@/lib/utils";
import { ACCESS_KEY_PATTERN, type ParsedReceipt } from "@/schemas/house.schema";
import type { ReceiptReading } from "@/schemas/receipt-photo.schema";

/** Os mesmos limites do que é guardado (`receiptBodySchema`). */
const MAX_STORE_NAME = 80;
const MAX_ITEM_NAME = 120;
const MAX_CODE = 60;
const MAX_UNIT = 10;
export const MAX_RECEIPT_ITEMS = 500;
const DEFAULT_UNIT = "UN";
const DEFAULT_STORE = "Mercado";
/** O preço unitário lido vale enquanto quantidade × preço bate com o total da linha, até 2 centavos (arredondamento). */
const UNIT_PRICE_TOLERANCE = 0.02;
/** Diferença entre a soma dos itens e o total que já vale um aviso: abaixo disso é arredondamento. */
const TOTAL_TOLERANCE = 0.05;

export interface DraftItem {
  /** Só para a lista da tela; não é guardado. */
  id: string;
  code: string;
  name: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  total: number;
  /** A IA não teve certeza: a tela marca a linha para conferir. */
  unsure: boolean;
}

export interface ReceiptDraft {
  storeName: string;
  /** Formatado (12.345.678/0001-90) ou vazio. */
  storeCnpj: string;
  /** Só dígitos; vazio quando não deu para ler. */
  accessKey: string;
  date: string;
  /** `false` quando a data não veio legível e ficou a de hoje: a tela pede para conferir. */
  isDateRead: boolean;
  total: number;
  items: DraftItem[];
}

const onlyDigits = (value: string | null) => (value ?? "").replace(/\D/g, "");
const clean = (value: string | null, max: number) => (value ?? "").replace(/\s+/g, " ").trim().slice(0, max);
const roundQuantity = (value: number) => Math.round(value * 1000) / 1000;

/**
 * A chave de acesso confere: 44 dígitos e o último é o dígito verificador (módulo 11, pesos 2 a 9 da direita para a
 * esquerda, como na NF-e). Pega a maioria dos números lidos errado na foto.
 */
export function isValidAccessKey(key: string): boolean {
  if (!ACCESS_KEY_PATTERN.test(key)) return false;
  let sum = 0;
  for (let index = 42, weight = 2; index >= 0; index -= 1) {
    sum += Number(key[index]) * weight;
    weight = weight === 9 ? 2 : weight + 1;
  }
  const remainder = sum % 11;
  const digit = remainder < 2 ? 0 : 11 - remainder;
  return digit === Number(key[43]);
}

export function formatCnpj(digits: string): string {
  if (digits.length !== 14) return "";
  return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8, 12)}-${digits.slice(12)}`;
}

/** O CNPJ de quem emitiu vem dentro da chave (do 7º ao 20º dígito): mais confiável que o lido no cabeçalho. */
export function cnpjFromAccessKey(key: string): string {
  return isValidAccessKey(key) ? formatCnpj(key.slice(6, 20)) : "";
}

/**
 * O preço de cada unidade (ou quilo): o lido, enquanto bate com quantidade × preço = total; senão, total ÷ quantidade.
 * Assim, corrigir a quantidade ou o total de uma linha não deixa um preço que não fecha.
 */
export function resolveUnitPrice(quantity: number, total: number, readUnitPrice: number | null): number {
  if (readUnitPrice !== null && readUnitPrice > 0 && Math.abs(round2(quantity * readUnitPrice) - total) <= UNIT_PRICE_TOLERANCE) {
    return roundQuantity(readUnitPrice);
  }
  return quantity > 0 ? round2(total / quantity) : 0;
}

export function getItemsTotal(items: Pick<DraftItem, "total">[]): number {
  return round2(items.reduce((sum, item) => sum + item.total, 0));
}

/** Quanto a soma dos itens passa (positivo) ou fica abaixo (negativo) do total, ou 0 quando bate. */
export function getTotalGap(draft: { items: Pick<DraftItem, "total">[]; total: number }): number {
  const gap = round2(getItemsTotal(draft.items) - draft.total);
  return Math.abs(gap) <= TOTAL_TOLERANCE ? 0 : gap;
}

/** O que a IA leu, arrumado para a tela de conferência. O que faltou vira um valor que a pessoa corrige. */
export function toReceiptDraft(reading: ReceiptReading, today: string): ReceiptDraft {
  const items = reading.items
    .map((item, index): DraftItem | null => {
      const name = clean(item.name, MAX_ITEM_NAME);
      if (!name || (item.total !== null && item.total < 0)) return null;
      const quantity = item.quantity !== null && item.quantity > 0 ? roundQuantity(item.quantity) : 1;
      const readTotal = item.total ?? (item.unitPrice !== null && item.unitPrice > 0 ? item.unitPrice * quantity : null);
      const total = readTotal === null ? 0 : round2(readTotal);
      return {
        id: `read-${index}`,
        code: clean(item.code, MAX_CODE),
        name,
        quantity,
        unit: clean(item.unit, MAX_UNIT).toUpperCase() || DEFAULT_UNIT,
        unitPrice: resolveUnitPrice(quantity, total, item.unitPrice),
        total,
        // Sem total nem quantidade legíveis, a linha precisa ser conferida, diga a IA o que disser.
        unsure: item.unsure || readTotal === null || item.quantity === null,
      };
    })
    .filter((item): item is DraftItem => item !== null)
    .slice(0, MAX_RECEIPT_ITEMS);

  const accessKey = onlyDigits(reading.accessKey);
  const keepKey = ACCESS_KEY_PATTERN.test(accessKey);
  // Uma nota não é do futuro: data adiante de hoje foi lida errado.
  const isDateRead = reading.date !== null && isDateValue(reading.date) && reading.date <= today;
  const total = reading.total !== null && reading.total > 0 ? round2(reading.total) : getItemsTotal(items);

  return {
    storeName: clean(reading.storeName, MAX_STORE_NAME) || DEFAULT_STORE,
    storeCnpj: (keepKey ? cnpjFromAccessKey(accessKey) : "") || formatCnpj(onlyDigits(reading.storeCnpj)),
    accessKey: keepKey ? accessKey : "",
    date: isDateRead && reading.date ? reading.date : today,
    isDateRead,
    total,
    items,
  };
}

export type FinishedReceipt = { receipt: ParsedReceipt; error?: undefined } | { error: string; receipt?: undefined };

/** O rascunho conferido, pronto para guardar; ou o que ainda falta corrigir, em palavras. */
export function finishReceipt(draft: ReceiptDraft, today: string): FinishedReceipt {
  const storeName = clean(draft.storeName, MAX_STORE_NAME);
  const accessKey = onlyDigits(draft.accessKey);
  if (!storeName) return { error: "Informe o nome do mercado." };
  if (!isDateValue(draft.date) || draft.date > today) return { error: "Confira a data da nota." };
  if (!(draft.total > 0)) return { error: "Informe o total pago." };
  if (draft.items.length === 0) return { error: "A nota precisa de pelo menos um item." };
  if (draft.items.some((item) => !clean(item.name, MAX_ITEM_NAME) || !(item.quantity > 0) || item.total < 0)) {
    return { error: "Há um item sem nome ou sem quantidade. Confira a lista." };
  }
  if (accessKey && !isValidAccessKey(accessKey)) {
    return { error: "A chave de acesso não confere. Corrija os números ou apague a chave." };
  }

  return {
    receipt: {
      accessKey: accessKey || null,
      storeName,
      storeCnpj: cnpjFromAccessKey(accessKey) || draft.storeCnpj,
      date: draft.date,
      total: round2(draft.total),
      items: draft.items.map((item) => ({
        code: clean(item.code, MAX_CODE),
        name: clean(item.name, MAX_ITEM_NAME),
        quantity: roundQuantity(item.quantity),
        unit: clean(item.unit, MAX_UNIT).toUpperCase() || DEFAULT_UNIT,
        unitPrice: item.unitPrice,
        total: round2(item.total),
      })),
    },
  };
}
