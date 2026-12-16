/** As gravações da casa. As contas de cada mês ficam em `house-summary.service.ts`. */
import { joinCardNote, splitCardNote } from "@/lib/house-card";
import { shiftMonth } from "@/lib/month";
import * as houseRepository from "@/repositories/house.repository";
import type { BillInput, BoxEntryInput, BoxInput, HouseRulesInput, NewPurchaseInput } from "@/schemas/house.schema";
import type { HouseBill, HouseBox, HousePurchase } from "@/types/house";
import type { MonthKey } from "@/types/month";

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

export async function addPurchase(input: NewPurchaseInput): Promise<void> {
  await houseRepository.savePurchase({ ...newStamp(), ...input, checkedMonths: [] });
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
