/** As gravações da casa. As contas de cada mês ficam em `house-summary.service.ts`. */
import { isUniqueViolation } from "@/lib/data/errors";
import { joinCardNote, MAX_NOTE_TEXT, splitCardNote } from "@/lib/house-card";
import { shiftMonth } from "@/lib/month";
import * as houseRepository from "@/repositories/house.repository";
import type {
  AddPurchaseInput,
  BillInput,
  BoxEntryInput,
  BoxInput,
  HouseRulesInput,
  NewPurchaseInput,
  NewReceiptInput,
} from "@/schemas/house.schema";
import type { HouseBill, HouseBox, HousePurchase } from "@/types/house";
import type { MonthKey } from "@/types/month";

import { getInvoiceMonth } from "./house-summary.service";
import { findLinkCandidates, findReceiptByKey } from "./receipt-metrics.service";
import { changeAmount } from "./schedule.service";

const newStamp = () => ({ id: crypto.randomUUID(), createdAt: new Date().toISOString() });

function findBill(id: string): HouseBill {
  const bill = houseRepository.readHouse().bills.find((item) => item.id === id);
  if (!bill) throw new Error("Conta não encontrada");
  return bill;
}

function findPurchase(id: string): HousePurchase {
  const purchase = houseRepository.readHouse().purchases.find((item) => item.id === id);
  if (!purchase) throw new Error("Compra não encontrada");
  return purchase;
}

function findBox(id: string): HouseBox {
  const box = houseRepository.readHouse().boxes.find((item) => item.id === id);
  if (!box) throw new Error("Caixinha não encontrada");
  return box;
}

/** O valor informado no mês: o de uma conta variável vale só nele; o de uma fixa segue o escopo escolhido. */
function withAmount(bill: HouseBill, { month, amount, scope, isVariable }: BillInput): HouseBill {
  if (isVariable) {
    const overrides = { ...bill.overrides };
    if (amount > 0) overrides[month] = amount;
    else delete overrides[month];
    return { ...bill, overrides };
  }
  return { ...bill, ...changeAmount(bill, month, amount, scope) };
}

export async function saveBill(input: BillInput): Promise<void> {
  const { id, flow, name, parentId, isVariable, month } = input;
  const current: HouseBill = id
    ? findBill(id)
    : { ...newStamp(), flow, name, parentId, isVariable, startMonth: month, endMonth: null, amounts: {}, overrides: {} };
  // Numa conta nova, o valor vale do mês em diante, não importa o escopo.
  const scope = id ? input.scope : "forward";
  const startMonth = month < current.startMonth ? month : current.startMonth;

  await houseRepository.saveBill(withAmount({ ...current, name, parentId, isVariable, startMonth }, { ...input, scope }));
}

/** Para de contar a partir do mês; se era o primeiro, a conta sai de vez. */
export async function stopBill(id: string, month: MonthKey): Promise<void> {
  const bill = findBill(id);
  if (month <= bill.startMonth) return houseRepository.deleteBill(id);

  const endMonth = shiftMonth(month, -1);
  const children = houseRepository.readHouse().bills.filter((item) => item.parentId === id);
  await Promise.all(
    [bill, ...children].map((item) =>
      // Um item que só começaria depois sai de vez: o fim não pode ser antes do começo.
      item.startMonth > endMonth ? houseRepository.deleteBill(item.id) : houseRepository.saveBill({ ...item, endMonth })
    )
  );
}

/**
 * Compra nova. De quem é o cartão é a cor do check, como o toque nele faz (`cyclePurchaseCheck`): marcado na fatura da
 * compra, sem marca na descrição é a segunda pessoa (verde) e com `[0]` a primeira (rosa). Sem escolha, fica vazio.
 */
export async function addPurchase({ card, ...input }: AddPurchaseInput): Promise<void> {
  await houseRepository.savePurchase({
    ...newStamp(),
    ...input,
    note: card === 0 ? joinCardNote(0, input.note) : input.note,
    checkedMonths: card === null ? [] : [getInvoiceMonth(input.date)],
  });
}

export async function updatePurchase(id: string, input: NewPurchaseInput): Promise<void> {
  await houseRepository.savePurchase({ ...findPurchase(id), ...input });
}

/** Um toque no check: vazio → verde → rosa (o outro cartão) → vazio. */
export async function cyclePurchaseCheck(id: string, month: MonthKey): Promise<void> {
  const purchase = findPurchase(id);
  const { card, text } = splitCardNote(purchase.note);
  const isChecked = purchase.checkedMonths.includes(month);

  if (!isChecked) {
    await houseRepository.savePurchase({ ...purchase, checkedMonths: [...purchase.checkedMonths, month] });
  } else if (card !== 0) {
    await houseRepository.savePurchase({ ...purchase, note: joinCardNote(0, text) });
  } else {
    const checkedMonths = purchase.checkedMonths.filter((item) => item !== month);
    await houseRepository.savePurchase({ ...purchase, note: text, checkedMonths });
  }
}

export async function deletePurchase(id: string): Promise<void> {
  await houseRepository.deletePurchase(id);
}

/** Uma regra da nota que a pessoa precisa ler (a action mostra a mensagem); os outros erros viram o aviso genérico. */
export class ReceiptRuleError extends Error {}

const ALREADY_SAVED = "Essa nota já foi lançada, talvez no outro celular. Ela aparece quando a página recarregar.";

/**
 * Grava a nota e traduz a recusa do banco pela chave repetida: o outro aparelho da casa pode ter lançado a mesma nota
 * depois que esta tela carregou os dados.
 */
async function saveReceiptOnce(...args: Parameters<typeof houseRepository.saveReceipt>): Promise<void> {
  try {
    await houseRepository.saveReceipt(...args);
  } catch (error) {
    throw isUniqueViolation(error) ? new ReceiptRuleError(ALREADY_SAVED) : error;
  }
}

/**
 * Guarda a nota lida. Ela vira uma compra do cartão (data e total da nota) ou se liga a uma compra já lançada à mão,
 * que passa a ter o valor e a data da nota (o que o cartão cobrou de fato). Com a chave de acesso, a mesma nota não
 * entra duas vezes; sem ela (ilegível na foto), não há como saber.
 */
export async function addReceipt({ receipt, category, purchaseId, card }: NewReceiptInput): Promise<void> {
  const house = houseRepository.readHouse();
  if (findReceiptByKey(house.receipts, receipt.accessKey)) throw new ReceiptRuleError(ALREADY_SAVED);
  const stamped = { ...newStamp(), ...receipt };

  if (purchaseId) {
    // Só uma das compras que a tela ofereceu: outra categoria, parcelada ou já com nota não serve.
    const candidate = findLinkCandidates(house, receipt).find((item) => item.purchase.id === purchaseId);
    if (!candidate) throw new Error("Compra não pode receber a nota");
    const previous = candidate.purchase;
    const next = { ...previous, date: receipt.date, amount: receipt.total };
    const isSame = previous.date === next.date && previous.amount === next.amount;
    await saveReceiptOnce({ ...stamped, purchaseId }, isSame ? null : { next, previous });
    return;
  }

  const storeName = receipt.storeName.slice(0, MAX_NOTE_TEXT);
  const next: HousePurchase = {
    ...newStamp(),
    date: receipt.date,
    category,
    amount: receipt.total,
    // De quem é o cartão é a cor do check, como o toque nele faz (`cyclePurchaseCheck`): marcado na fatura da compra,
    // sem marca na descrição é a segunda pessoa (verde) e com `[0]` a primeira (rosa). Sem escolha, fica vazio.
    note: card === 0 ? joinCardNote(0, storeName) : storeName,
    installments: 1,
    checkedMonths: card === null ? [] : [getInvoiceMonth(receipt.date)],
  };
  await saveReceiptOnce({ ...stamped, purchaseId: next.id }, { next, previous: null });
}

/** Desliga a nota da compra: a nota sai, a compra continua na fatura como está. */
export async function deleteReceipt(id: string): Promise<void> {
  if (!houseRepository.readHouse().receipts.some((receipt) => receipt.id === id)) throw new Error("Nota não encontrada");
  await houseRepository.deleteReceipt(id);
}

export async function saveBox({ id, ...input }: BoxInput): Promise<void> {
  const current: HouseBox = id ? findBox(id) : { ...newStamp(), ...input, entries: [] };
  await houseRepository.saveBox({ ...current, ...input });
}

export async function addBoxEntry({ boxId, ...entry }: BoxEntryInput): Promise<void> {
  const box = findBox(boxId);
  await houseRepository.saveBox({ ...box, entries: [...box.entries, { id: crypto.randomUUID(), ...entry }] });
}

export async function deleteBox(id: string): Promise<void> {
  await houseRepository.deleteBox(id);
}

export async function togglePaid(month: MonthKey, person: 0 | 1): Promise<void> {
  const { settings } = houseRepository.readHouse();
  const current = settings.paid[month] ?? [];
  const next = current.includes(person) ? current.filter((item) => item !== person) : [...current, person];
  await houseRepository.saveSettings({ ...settings, paid: { ...settings.paid, [month]: next } });
}

export async function saveRules(rules: HouseRulesInput): Promise<void> {
  const { settings } = houseRepository.readHouse();
  await houseRepository.saveSettings({ ...settings, ...rules });
}
