import { MONTH_NAMES, parseMonthKey } from "@/lib/month";
import { cn } from "@/lib/utils";
import { projectMonths } from "@/services/landing-simulator.service";

import { EXAMPLE_DAILY, EXAMPLE_FIXED, EXAMPLE_ONE_OFF, EXAMPLE_PURCHASES, PROJECTED_MONTHS } from "./landing-data";
import { PANEL, PANEL_TITLE, formatWhole } from "./landing-ui";

const MONTHS = projectMonths({
  months: PROJECTED_MONTHS,
  daily: EXAMPLE_DAILY,
  fixed: EXAMPLE_FIXED,
  purchases: EXAMPLE_PURCHASES,
  oneOff: EXAMPLE_ONE_OFF,
});
const TOTAL = MONTHS.reduce((sum, month) => sum + month.surplus, 0);
const TOP = Math.max(...MONTHS.map((month) => month.surplus));
/** A altura da maior coluna de sobra, em px; as parcelas usam a mesma escala. */
const CHART_HEIGHT = 210;

const scale = (value: number) => `${Math.round((value / TOP) * CHART_HEIGHT)}px`;

/** A sobra de cada mês para cima e as parcelas para baixo; em duas fileiras de seis quando falta largura. */
export function ProjectionChart() {
  return (
    <div className={cn(PANEL, "flex flex-col gap-6")}>
      <div className="flex flex-col gap-1.5">
        <h3 className={PANEL_TITLE}>Dá para juntar {formatWhole(TOTAL)} até nov/27</h3>
        <span className="text-[15px] text-muted">Cada parcela que acaba aumenta a sobra do mês seguinte.</span>
      </div>
      <ul className="m-0 mt-auto grid list-none grid-cols-6 items-end gap-x-1 gap-y-4 p-0 text-center md:grid-cols-12 md:gap-x-2.5">
        {MONTHS.map((month, index) => (
          <li key={month.month} className="flex min-w-0 flex-col">
            <span className="money pb-1.5 text-[12px] font-bold sm:text-[14px]">{Math.round(month.surplus).toLocaleString("pt-BR")}</span>
            <span aria-hidden className={cn("rounded-[10px]", index === 0 ? "bg-lime" : "bg-chart-soft")} style={{ height: scale(month.surplus) }} />
            <span className={cn("py-1.5 text-[14px]", index === 0 ? "font-bold" : "font-medium")}>{MONTH_NAMES[parseMonthKey(month.month).monthIndex].slice(0, 3).toLowerCase()}</span>
            <span aria-hidden className="h-11">
              {month.installments > 0 && <span className="block rounded-[8px] bg-parcel" style={{ height: scale(month.installments) }} />}
            </span>
            <span className="h-[38px] text-[10px] leading-[1.3] text-muted sm:text-[12.5px]">{month.ending && `fim do ${month.ending}`}</span>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-[14px] text-muted">
        <span className="flex items-center gap-2">
          <span aria-hidden className="h-3.5 w-3.5 rounded-[5px] bg-chart-soft" />
          sobra do mês
        </span>
        <span className="flex items-center gap-2">
          <span aria-hidden className="h-3.5 w-3.5 rounded-[5px] bg-parcel" />
          parcelas
        </span>
      </div>
    </div>
  );
}
