import type { WorkSettingsInput } from "@/schemas/income.schema";
import type { DayEntry, Income, PayCycleRules } from "@/types/income";

import * as database from "./database";
import { dataStore } from "./data-store";

export function readIncome(): Income {
  return dataStore.getData().income;
}

export async function saveWorkSettings(settings: WorkSettingsInput): Promise<void> {
  await dataStore.write(
    (data) => ({ ...data, income: { ...data.income, ...settings } }),
    () => database.saveWorkSettings(settings)
  );
}

export async function savePayCycle(payCycle: PayCycleRules): Promise<void> {
  await dataStore.write(
    (data) => ({ ...data, income: { ...data.income, payCycle } }),
    () => database.savePayCycle(payCycle)
  );
}

/** O dia com as horas dele (sem horas, não sobra registro antigo delas); `null` apaga o dia. */
function withDay(income: Income, date: string, entry: DayEntry | null): Income {
  const daily = { ...income.daily };
  const hours = { ...income.hours };
  delete daily[date];
  delete hours[date];
  if (entry) daily[date] = entry.amount;
  if (entry?.hours) hours[date] = entry.hours;
  return { ...income, daily, hours };
}

/** Folgas planejadas: valor zero, sem horas. */
export async function saveTimeOff(dates: string[]): Promise<void> {
  await dataStore.write(
    (data) => ({ ...data, income: dates.reduce((income, date) => withDay(income, date, { amount: 0 }), data.income) }),
    () => database.insertTimeOff(dates)
  );
}

export async function deleteTimeOff(dates: string[]): Promise<void> {
  await dataStore.write(
    (data) => ({ ...data, income: dates.reduce((income, date) => withDay(income, date, null), data.income) }),
    () => database.deleteTimeOff(dates)
  );
}

export async function saveDay(date: string, entry: DayEntry | null): Promise<void> {
  await dataStore.write(
    (data) => ({ ...data, income: withDay(data.income, date, entry) }),
    () => (entry ? database.upsertWorkDay(date, entry) : database.deleteWorkDay(date))
  );
}
