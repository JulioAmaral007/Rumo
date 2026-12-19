import type { AppData } from "@/types/app-data";
import type { House, HouseBill, HouseBox, HousePurchase, HouseReceipt, HouseSettings } from "@/types/house";

import * as database from "./database";
import { dataStore } from "./data-store";

export function readHouse(): House {
  return dataStore.getData().house;
}

function withHouse(data: AppData, change: (house: House) => House): AppData {
  return { ...data, house: change(data.house) };
}

/** Troca o item de mesmo id, ou acrescenta no fim. */
function upsertById<T extends { id: string }>(list: T[], item: T): T[] {
  return list.some((other) => other.id === item.id)
    ? list.map((other) => (other.id === item.id ? item : other))
    : [...list, item];
}

export async function saveSettings(settings: HouseSettings): Promise<void> {
  await dataStore.write(
    (data) => withHouse(data, (house) => ({ ...house, settings })),
    () => database.upsertHouseSettings(settings)
  );
}

export async function saveBill(bill: HouseBill): Promise<void> {
  await dataStore.write(
    (data) => withHouse(data, (house) => ({ ...house, bills: upsertById(house.bills, bill) })),
    () => database.upsertHouseBill(bill)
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
  await dataStore.write(
    (data) => withHouse(data, (house) => ({ ...house, purchases: upsertById(house.purchases, purchase) })),
    () => database.upsertHousePurchase(purchase)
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
  await dataStore.write(
    (data) =>
      withHouse(data, (house) => ({
        ...house,
        purchases: purchase ? upsertById(house.purchases, purchase.next) : house.purchases,
        receipts: upsertById(house.receipts, receipt),
      })),
    async () => {
      if (purchase) await database.upsertHousePurchase(purchase.next);
      try {
        await database.upsertHouseReceipt(receipt);
      } catch (error) {
        if (purchase?.previous) await database.upsertHousePurchase(purchase.previous).catch(() => undefined);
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

export async function saveBox(box: HouseBox): Promise<void> {
  await dataStore.write(
    (data) => withHouse(data, (house) => ({ ...house, boxes: upsertById(house.boxes, box) })),
    () => database.upsertHouseBox(box)
  );
}

export async function deleteBox(id: string): Promise<void> {
  await dataStore.write(
    (data) => withHouse(data, (house) => ({ ...house, boxes: house.boxes.filter((box) => box.id !== id) })),
    () => database.deleteHouseBox(id)
  );
}
