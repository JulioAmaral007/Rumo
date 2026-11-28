/** Regras de um valor mensal com reajustes (usadas pelos gastos fixos e pelo salário). */
import type { MonthlySchedule } from "@/types/income";
import type { MonthKey } from "@/types/month";

export type EditScope = "forward" | "month";

/** O ajuste do próprio mês ou o último valor definido até ele; `null` se ainda não havia valor. */
export function amountInMonth({ amounts, overrides }: MonthlySchedule, month: MonthKey): number | null {
  const override = overrides[month];
  if (override !== undefined) return override;

  const since = Object.keys(amounts)
    .filter((key) => key <= month)
    .sort()
    .at(-1);
  return since === undefined ? null : (amounts[since] ?? null);
}

/**
 * "forward" define o valor deste mês em diante (substitui reajustes posteriores);
 * "month" muda só este mês.
 */
export function changeAmount(
  schedule: MonthlySchedule,
  month: MonthKey,
  amount: number,
  scope: EditScope
): MonthlySchedule {
  if (scope === "month") {
    return { amounts: schedule.amounts, overrides: { ...schedule.overrides, [month]: amount } };
  }

  const amounts = Object.fromEntries(Object.entries(schedule.amounts).filter(([key]) => key < month));
  const overrides = { ...schedule.overrides };
  delete overrides[month];
  return { amounts: { ...amounts, [month]: amount }, overrides };
}
