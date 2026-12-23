import { MONTH_NAMES, parseMonthKey } from "@/lib/month";
import { cn } from "@/lib/utils";
import { getWorkDates } from "@/services/landing-simulator.service";

import { COMPARED_MONTHS, EXAMPLE_MONTH } from "./landing-data";
import { SECTION_TITLE, formatWhole } from "./landing-ui";

const ROWS = COMPARED_MONTHS.map((month) => ({
  month,
  name: MONTH_NAMES[parseMonthKey(month).monthIndex],
  days: getWorkDates(month).length,
}));
const MOST_DAYS = Math.max(...ROWS.map((row) => row.days));
const [NOVEMBER, DECEMBER] = ROWS;

/** O mesmo dia de trabalho em cinco meses: o que muda é quantos dias úteis cada um tem. */
export function MonthComparison({ daily }: { daily: number }) {
  return (
    <section className="mt-5 grid gap-9 rounded-[24px] bg-deep px-[18px] py-7 text-on-deep sm:rounded-[28px] sm:p-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:gap-16">
      <div className="flex flex-col gap-4">
        <h2 className={cn(SECTION_TITLE, "display font-bold")}>
          Mesma hora, mesmo trabalho, {formatWhole((DECEMBER.days - NOVEMBER.days) * daily)} de diferença.
        </h2>
        <p className="m-0 text-[16px] text-on-deep-muted">
          Novembro teve {NOVEMBER.days} dias úteis e dezembro tem {DECEMBER.days}. Com {formatWhole(daily)} por dia, é essa
          a diferença no fim do mês.
        </p>
      </div>
      <ul className="m-0 flex list-none flex-col justify-between gap-[18px] p-0">
        {ROWS.map((row) => (
          <li key={row.month} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1.5 sm:grid-cols-[110px_minmax(0,1fr)_110px] sm:gap-5">
            <span className="text-[16px] font-semibold">{row.name}</span>
            <span aria-hidden className="flex h-8 gap-[3px] max-sm:col-span-2 max-sm:row-start-2 sm:h-11 sm:gap-[5px]">
              {Array.from({ length: MOST_DAYS }, (_, index) => (
                <span
                  key={index}
                  className={cn(
                    "flex-1 rounded-[5px]",
                    index >= row.days ? "bg-deep-empty" : row.month === EXAMPLE_MONTH ? "bg-lime" : "bg-lime/50"
                  )}
                />
              ))}
            </span>
            <span className="flex flex-col text-right">
              <strong className="money text-[17px] font-bold tracking-[-0.02em]">{formatWhole(row.days * daily)}</strong>
              <span className="text-[13px] text-on-deep-muted">{row.days} dias</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
