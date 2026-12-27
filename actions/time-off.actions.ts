import { timeOffDatesSchema, timeOffSchema } from "@/schemas/time-off.schema";
import type { TimeOffInput } from "@/schemas/time-off.schema";
import * as timeOffService from "@/services/time-off.service";

interface TimeOffActionState {
  error?: string;
}

interface PlanTimeOffActionState extends TimeOffActionState {
  /** Os dias marcados, para o aviso e o "Desfazer". */
  dates?: string[];
}

const SAVE_ERROR = "Não foi possível salvar. Confira a internet e tente de novo.";

export async function planTimeOffAction(input: TimeOffInput, today: string): Promise<PlanTimeOffActionState> {
  const parsed = timeOffSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };
  if (parsed.data.start < today) return { error: "A folga começa hoje ou depois. Num dia que passou, use “Não trabalhei”." };

  try {
    const dates = await timeOffService.planTimeOff(parsed.data);
    return dates.length > 0 ? { dates } : { error: "Não há dia útil livre nesse período." };
  } catch (error) {
    console.error("[action:planTimeOff]", error);
    return { error: SAVE_ERROR };
  }
}

export async function removeTimeOffAction(dates: string[]): Promise<TimeOffActionState> {
  const parsed = timeOffDatesSchema.safeParse(dates);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };

  try {
    await timeOffService.removeTimeOff(parsed.data);
    return {};
  } catch (error) {
    console.error("[action:removeTimeOff]", error);
    return { error: SAVE_ERROR };
  }
}
