import { canOpenHouse, getActiveHouse } from "@/lib/house-access";
import type { AppData } from "@/types/app-data";
import type {
  BoxEntry,
  House,
  HouseBill,
  HouseBox,
  HouseBoxDetails,
  HousePurchase,
  HouseReceipt,
  HouseRules,
  LinkedHouse,
} from "@/types/house";

import * as database from "./database";
import { dataStore } from "./data-store";

/** A casa que está na tela: a da conta ligada, quando há uma. */
export function readHouse(): House {
  return getActiveHouse(dataStore.getData());
}

/** A casa ligada a esta conta pessoal; `null` sem vínculo. */
export function readLinkedHouse(): LinkedHouse | null {
  return dataStore.getData().linkedHouse;
}

/** Só a casa da própria conta: é a que vai no backup. */
export function readOwnHouse(): House {
  return dataStore.getData().house;
}

/** A conta para onde as linhas novas vão; `null` é a própria. */
function linkedHouseId(): string | null {
  return dataStore.getData().linkedHouse?.houseId ?? null;
}

function withHouse(data: AppData, change: (house: House) => House): AppData {
  const link = data.linkedHouse;
  if (link && canOpenHouse(link)) return { ...data, linkedHouse: { ...link, house: change(link.house) } };
  return { ...data, house: change(data.house) };
}

/** Troca o item de mesmo id, ou acrescenta no fim. */
function upsertById<T extends { id: string }>(list: T[], item: T): T[] {
  return list.some((other) => other.id === item.id)
    ? list.map((other) => (other.id === item.id ? item : other))
    : [...list, item];
}

export async function saveRules(rules: HouseRules): Promise<void> {
  const houseId = linkedHouseId();
  await dataStore.write(
    (data) => withHouse(data, (house) => ({ ...house, settings: { ...house.settings, ...rules } })),
    () => database.upsertHouseRules(rules, houseId)
  );
}

function withPaid(house: House, { month, person, isPaid }: database.PaidChange): House {
  const others = (house.settings.paid[month] ?? []).filter((item) => item !== person);
  const payers = isPaid ? [...others, person].sort() : others;
  return { ...house, settings: { ...house.settings, paid: { ...house.settings.paid, [month]: payers } } };
}

/** Vai só a marca da pessoa: o outro celular pode ter marcado a outra depois que esta tela carregou. */
export async function setPaid(change: database.PaidChange): Promise<void> {
  const houseId = linkedHouseId();
  const { settings } = withPaid(readHouse(), change);
  await dataStore.write(
    (data) => withHouse(data, (house) => withPaid(house, change)),
    () => database.setHousePaid(change, settings, houseId)
  );
}

export async function saveBill(bill: HouseBill): Promise<void> {
  const houseId = linkedHouseId();
  await dataStore.write(
    (data) => withHouse(data, (house) => ({ ...house, bills: upsertById(house.bills, bill) })),
    () => database.upsertHouseBill(bill, houseId)
  );
}

/** Os itens da conta vão junto, como o banco faz (`on delete cascade`). */
export async function deleteBill(id: string): Promise<void> {
  await dataStore.write(
    (data) =>
      withHouse(data, (house) => ({
        ...house,
        bills: house.bills.filter((bill) => bill.id !== id && bill.parentId !== id),
      })),
    () => database.deleteHouseBill(id)
  );
}

export async function savePurchase(purchase: HousePurchase): Promise<void> {
  const houseId = linkedHouseId();
  await dataStore.write(
    (data) => withHouse(data, (house) => ({ ...house, purchases: upsertById(house.purchases, purchase) })),
    () => database.upsertHousePurchase(purchase, houseId)
  );
}

export async function deletePurchase(id: string): Promise<void> {
  await dataStore.write(
    // As notas da compra vão junto, como o banco faz (`on delete cascade`).
    (data) =>
      withHouse(data, (house) => ({
        ...house,
        purchases: house.purchases.filter((purchase) => purchase.id !== id),
        receipts: house.receipts.filter((receipt) => receipt.purchaseId !== id),
      })),
    () => database.deleteHousePurchase(id)
  );
}

/** A compra que muda junto com a nota: criada (`previous` nulo) ou ajustada ao valor e à data da nota. */
export interface ReceiptPurchaseChange {
  next: HousePurchase;
  previous: HousePurchase | null;
}

/**
 * Guarda a nota e, se for o caso, a compra que ela cria ou ajusta. Vão na mesma escrita da fila: se a nota falhar
 * depois de a compra ter sido gravada, a compra volta ao que era (a nova é apagada), para a nota lida de novo não virar
 * uma compra repetida nem deixar a compra com o valor trocado.
 */
export async function saveReceipt(receipt: HouseReceipt, purchase: ReceiptPurchaseChange | null): Promise<void> {
  const houseId = linkedHouseId();
  await dataStore.write(
    (data) =>
      withHouse(data, (house) => ({
        ...house,
        purchases: purchase ? upsertById(house.purchases, purchase.next) : house.purchases,
        receipts: upsertById(house.receipts, receipt),
      })),
    async () => {
      if (purchase) await database.upsertHousePurchase(purchase.next, houseId);
      try {
        await database.upsertHouseReceipt(receipt, houseId);
      } catch (error) {
        if (purchase?.previous) await database.upsertHousePurchase(purchase.previous, houseId).catch(() => undefined);
        else if (purchase) await database.deleteHousePurchase(purchase.next.id).catch(() => undefined);
        throw error;
      }
    }
  );
}

/** Tira a nota; a compra a que ela estava ligada fica como está. */
export async function deleteReceipt(id: string): Promise<void> {
  await dataStore.write(
    (data) => withHouse(data, (house) => ({ ...house, receipts: house.receipts.filter((receipt) => receipt.id !== id) })),
    () => database.deleteHouseReceipt(id)
  );
}

export async function insertBox(box: HouseBox): Promise<void> {
  const houseId = linkedHouseId();
  await dataStore.write(
    (data) => withHouse(data, (house) => ({ ...house, boxes: [...house.boxes, box] })),
    () => database.insertHouseBox(box, houseId)
  );
}

function changeBox(data: AppData, id: string, change: (box: HouseBox) => HouseBox): AppData {
  return withHouse(data, (house) => ({ ...house, boxes: house.boxes.map((box) => (box.id === id ? change(box) : box)) }));
}

export async function updateBox(id: string, details: HouseBoxDetails): Promise<void> {
  await dataStore.write(
    (data) => changeBox(data, id, (box) => ({ ...box, ...details })),
    () => database.updateHouseBox(id, details)
  );
}

/** Vai só o depósito novo: o outro celular pode ter guardado algo depois que esta tela carregou. */
export async function addBoxEntry(box: HouseBox, entry: BoxEntry): Promise<void> {
  const withEntry = (current: HouseBox): HouseBox => ({ ...current, entries: [...current.entries, entry] });
  await dataStore.write(
    (data) => changeBox(data, box.id, withEntry),
    () => database.addHouseBoxEntry(withEntry(box), entry)
  );
}

export async function deleteBox(id: string): Promise<void> {
  await dataStore.write(
    (data) => withHouse(data, (house) => ({ ...house, boxes: house.boxes.filter((box) => box.id !== id) })),
    () => database.deleteHouseBox(id)
  );
}
