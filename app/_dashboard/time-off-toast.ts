import { toast } from "sonner";

import { planTimeOffAction, removeTimeOffAction } from "@/actions/time-off.actions";
import { dayMonthLabel } from "@/lib/month";
import type { TimeOffInput } from "@/schemas/time-off.schema";

import { showRemovalToast } from "./removal-toast";

/** "08/02" ou "08/02 a 12/02". */
export function periodLabel({ start, end }: TimeOffInput): string {
  return start === end ? dayMonthLabel(start) : `${dayMonthLabel(start)} a ${dayMonthLabel(end)}`;
}

/** Marca a folga e avisa, com "Desfazer". Devolve se deu certo. */
export async function planTimeOffWithToast(input: TimeOffInput, today: string): Promise<boolean> {
  const { dates, error } = await planTimeOffAction(input, today);
  if (!dates) {
    toast.error(error);
    return false;
  }
  const count = dates.length === 1 ? "1 dia útil saiu" : `${dates.length} dias úteis saíram`;
  showRemovalToast(`Folga marcada: ${periodLabel(input)}. ${count} do previsto.`, dates, removeTimeOffAction);
  return true;
}

/** Desmarca a folga. O período não tem outro dia útil livre dentro dele, então marcá-lo de novo desfaz. */
export async function removeTimeOffWithToast(period: TimeOffInput & { dates: string[] }, today: string): Promise<void> {
  const { error } = await removeTimeOffAction(period.dates);
  if (error) {
    toast.error(error);
    return;
  }
  showRemovalToast(`Folga desmarcada: ${periodLabel(period)}. Volta a contar no previsto.`, period, ({ start, end }) =>
    planTimeOffAction({ start, end }, today)
  );
}
