import { closingDayInputSchema, cycleDatesInputSchema } from "@/schemas/pay-cycle.schema";
import type { ClosingDayInput, CycleDatesInput } from "@/schemas/pay-cycle.schema";
import { monthKeySchema } from "@/schemas/expense.schema";
import * as payCycleService from "@/services/pay-cycle.service";
import type { MonthKey } from "@/types/month";

interface PayCycleActionState {
  error?: string;
}

const SAVE_ERROR = "Não foi possível salvar. Confira a internet e tente de novo.";

export async function setClosingDayAction(input: ClosingDayInput): Promise<PayCycleActionState> {
  const parsed = closingDayInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };

  try {
    await payCycleService.setClosingDay(parsed.data);
    return {};
  } catch (error: unknown) {
    console.error("[action:setClosingDay]", error);
    return { error: SAVE_ERROR };
  }
}

export async function setCycleDatesAction(input: CycleDatesInput): Promise<PayCycleActionState> {
  const parsed = cycleDatesInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };

  try {
    await payCycleService.setCycleDates(parsed.data);
    return {};
  } catch (error: unknown) {
    console.error("[action:setCycleDates]", error);
    return { error: SAVE_ERROR };
  }
}

export async function resetCycleAction(month: MonthKey): Promise<PayCycleActionState> {
  const parsed = monthKeySchema.safeParse(month);
  if (!parsed.success) return { error: "Dados inválidos" };

  try {
    await payCycleService.resetCycle(parsed.data);
    return {};
  } catch (error: unknown) {
    console.error("[action:resetCycle]", error);
    return { error: SAVE_ERROR };
  }
}
