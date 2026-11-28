import { dailyHoursSchema, workSettingsSchema } from "@/schemas/income.schema";
import type { DailyHoursInput, WorkSettingsInput } from "@/schemas/income.schema";
import * as incomeService from "@/services/income.service";
import type { DayEntry } from "@/types/income";

export interface IncomeActionState {
  error?: string;
}

export interface RemoveEarningActionState extends IncomeActionState {
  /** O lançamento apagado, para o "Desfazer". */
  previous?: DayEntry;
}

const SAVE_ERROR = "Não foi possível salvar. Confira a internet e tente de novo.";

export async function setWorkSettingsAction(input: WorkSettingsInput): Promise<IncomeActionState> {
  const parsed = workSettingsSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };

  try {
    await incomeService.setWorkSettings(parsed.data);
    return {};
  } catch {
    return { error: SAVE_ERROR };
  }
}

export async function setDailyHoursAction(input: DailyHoursInput, today: string): Promise<IncomeActionState> {
  const parsed = dailyHoursSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };
  if (parsed.data.date > today) return { error: "Não dá para lançar um dia que ainda não chegou." };

  try {
    await incomeService.setDailyHours(parsed.data, today);
    return {};
  } catch {
    return { error: SAVE_ERROR };
  }
}

export async function removeDailyEarningAction(date: string): Promise<RemoveEarningActionState> {
  try {
    return { previous: (await incomeService.removeDailyEarning(date)) ?? undefined };
  } catch {
    return { error: SAVE_ERROR };
  }
}

export async function restoreDailyEarningAction(date: string, entry: DayEntry): Promise<IncomeActionState> {
  try {
    await incomeService.restoreDailyEarning(date, entry);
    return {};
  } catch {
    return { error: SAVE_ERROR };
  }
}
