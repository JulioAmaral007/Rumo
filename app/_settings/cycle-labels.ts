import { dayMonthLabel, monthLabel, shiftMonth } from "@/lib/month";
import { capitalize } from "@/lib/utils";
import type { PayCycle } from "@/types/income";
import type { MonthKey } from "@/types/month";

/** "26/11 a 25/12". */
export function cycleRange({ start, end }: PayCycle): string {
  return `${dayMonthLabel(start)} a ${dayMonthLabel(end)}`;
}

/** Os meses de um `Select`, de `before` antes a `after` depois de `current`. */
export function monthOptions(current: MonthKey, before: number, after: number) {
  return Array.from({ length: before + after + 1 }, (_, index) => {
    const month = shiftMonth(current, index - before);
    return { value: month, label: capitalize(monthLabel(month)) };
  });
}
