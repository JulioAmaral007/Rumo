import { ArrowRight } from "lucide-react";

import { monthLabel } from "@/lib/month";
import { capitalize, cn, formatCurrencyBRL, round2 } from "@/lib/utils";
import type { TimeOffMonth } from "@/types/time-off";

/** A prévia da folga: quanto deixa de entrar e como fica a sobra prevista de cada mês que ela toca. */
export function TimeOffImpact({ months }: { months: TimeOffMonth[] }) {
  const days = months.reduce((sum, { days }) => sum + days, 0);
  const cost = round2(months.reduce((sum, { cost }) => sum + cost, 0));

  return (
    <section
      aria-label="Impacto da folga"
      aria-live="polite"
      className="flex flex-col gap-3 rounded-[20px] bg-lime-soft p-4 ring-1 ring-inset ring-lime-line sm:p-5"
    >
      {days === 0 ? (
        <p className="text-[14px] text-muted">
          Nenhum dia útil livre nesse período: fim de semana e feriado já não contam, e dias lançados não mudam.
        </p>
      ) : (
        <>
          <p className="text-[15px] text-ink">
            <strong>{days === 1 ? "1 dia útil" : `${days} dias úteis`}</strong> de folga:{" "}
            <strong className="money whitespace-nowrap">{formatCurrencyBRL(cost)}</strong> a menos no salário previsto.
          </p>
          <ul className="flex flex-col gap-2.5">
            {months.map(({ month, before, after }) => (
              <li key={month} className="flex flex-col gap-0.5">
                <span className="text-[13px] text-muted">{capitalize(monthLabel(month))}, sobra prevista</span>
                <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <span className="money text-[14px] text-muted line-through">{formatCurrencyBRL(before)}</span>
                  <ArrowRight className="h-4 w-4 flex-none text-muted" aria-hidden />
                  <span className={cn("money text-[17px] font-bold", after < 0 ? "text-bad" : "text-ink")}>
                    {formatCurrencyBRL(after)}
                  </span>
                  {after < 0 && <span className="text-[12.5px] font-medium text-bad">fica faltando</span>}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
