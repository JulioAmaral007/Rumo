import type { AppData } from "@/types/app-data";
import type { House, HouseBill, HouseBox, HousePurchase, HouseSettings } from "@/types/house";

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
    (data) =>
      withHouse(data, (house) => ({ ...house, purchases: house.purchases.filter((purchase) => purchase.id !== id) })),
    () => database.deleteHousePurchase(id)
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
