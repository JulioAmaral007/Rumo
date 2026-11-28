import type { YieldSettingsInput } from "@/schemas/investment.schema";
import type { Investment, Portfolio } from "@/types/investment";

import * as database from "./database";
import { dataStore } from "./data-store";

export function readPortfolio(): Portfolio {
  return dataStore.getData().portfolio;
}

/** Cria o registro ou substitui o de mesmo `id`, sem mudar a posição dele. */
export async function saveInvestment(investment: Investment): Promise<void> {
  await dataStore.write(
    (data) => {
      const { items } = data.portfolio;
      const exists = items.some((item) => item.id === investment.id);
      const next = exists
        ? items.map((item) => (item.id === investment.id ? investment : item))
        : [...items, investment];
      return { ...data, portfolio: { ...data.portfolio, items: next } };
    },
    () => database.upsertInvestment(investment)
  );
}

export async function deleteInvestment(id: string): Promise<void> {
  await dataStore.write(
    (data) => ({
      ...data,
      portfolio: { ...data.portfolio, items: data.portfolio.items.filter((item) => item.id !== id) },
    }),
    () => database.deleteInvestment(id)
  );
}

export async function saveYieldSettings(settings: YieldSettingsInput): Promise<void> {
  await dataStore.write(
    (data) => ({ ...data, portfolio: { ...data.portfolio, ...settings } }),
    () => database.saveYieldSettings(settings)
  );
}
