import type { Asset } from "@/types/asset";

import * as database from "./database";
import { dataStore } from "./data-store";

export function readAssets(): Asset[] {
  return dataStore.getData().assets;
}

/** Cria o registro ou substitui o de mesmo `id`, sem mudar a posição dele. */
export async function saveAsset(asset: Asset): Promise<void> {
  await dataStore.write(
    (data) => {
      const exists = data.assets.some((item) => item.id === asset.id);
      const assets = exists
        ? data.assets.map((item) => (item.id === asset.id ? asset : item))
        : [...data.assets, asset];
      return { ...data, assets };
    },
    () => database.upsertAsset(asset)
  );
}

export async function deleteAsset(id: string): Promise<void> {
  await dataStore.write(
    (data) => ({ ...data, assets: data.assets.filter((item) => item.id !== id) }),
    () => database.deleteAsset(id)
  );
}
