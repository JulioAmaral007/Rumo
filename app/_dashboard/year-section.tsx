import { CalendarRange } from "lucide-react";

import { monthName, parseMonthKey } from "@/lib/month";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import { LEFT_START } from "@/services/year.service";
import type { MonthKey } from "@/types/month";
import type { YearMonth, YearSummary } from "@/types/year";

interface YearSectionProps {
  summary: YearSummary;
  /** O mês escolhido no topo: é a barra destacada. */
  month: MonthKey;
}

/** Altura, em px, do maior ganho do ano: o número escrito em cima cabe no que sobra da coluna. */
const SCALE = 84;
const whole = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });
const shortName = (month: MonthKey) => monthName(month).slice(0, 3);
const countMonths = (count: number) => `${count} ${count === 1 ? "mês" : "meses"}`;

/** "sobrou 1.182", "faltou 90", "em andamento" ou, num mês sem as contas no app, nada. */
function describeLeft({ left, isOpen }: YearMonth): string | null {
  if (left === null) return isOpen ? "em andamento" : null;
  return `${left < 0 ? "faltou" : "sobrou"} ${whole.format(Math.abs(left))}`;
}

/** A sobra do ano numa frase, com os meses de que ela é: "desde dezembro" quando antes deles há ganho sem as contas. */
function LeftSentence({ months, leftMonths, expenses, left }: YearSummary) {
  if (left === null) {
    return months.some((item) => item.isOpen)
      ? "A sobra aparece quando o ciclo em andamento fechar."
      : `A sobra conta a partir de ${monthName(LEFT_START)} de ${parseMonthKey(LEFT_START).year}.`;
  }
  const first = months.find((item) => item.left !== null);
  const isPartial = months.some((item) => item.hasEntries && !item.isOpen && item.left === null);
  const period = isPartial && first ? `desde ${monthName(first.month)}` : `em ${countMonths(leftMonths)} ${leftMonths === 1 ? "fechado" : "fechados"}`;
  return (
    <>
      {left < 0 ? "Faltou" : "Sobrou"}{" "}
      <strong className={cn("money font-semibold", left < 0 ? "text-bad" : "text-ink")}>{formatCurrencyBRL(Math.abs(left))}</strong>{" "}
      {period}, depois de {formatCurrencyBRL(expenses)} em contas.
    </>
  );
}

function describeMonth(item: YearMonth): string {
  const { month, earned, hasEntries } = item;
  if (!hasEntries) return `${monthName(month)}: sem lançamento`;
  const left = describeLeft(item);
  return `${monthName(month)}: ganhou ${formatCurrencyBRL(earned)}${left ? `, ${left}` : ""}`;
}

const barClass = (item: YearMonth, month: MonthKey) => (item.month === month ? "bg-lime" : "bg-chart-soft");
const nameClass = (item: YearMonth, month: MonthKey) => (item.month === month ? "font-bold text-ink" : "text-muted");
const leftClass = (left: number | null) => (left !== null && left < 0 ? "text-bad" : "text-muted");

/** Card largo: uma coluna por mês do ano, com o ganho em cima e a sobra embaixo do nome. */
function Columns({ months, month, max }: { months: YearMonth[]; month: MonthKey; max: number }) {
  return (
    <div className="hidden gap-1 @xl:flex @3xl:gap-2">
      {months.map((item) => (
        <div key={item.month} role="img" aria-label={describeMonth(item)} className="flex min-w-0 flex-1 flex-col items-center">
          <div className="flex h-[108px] w-full flex-col items-center justify-end gap-1.5">
            {item.hasEntries && <span className="money text-[12px] font-bold text-ink @3xl:text-[14px]">{whole.format(item.earned)}</span>}
            <span
              className={cn("w-full flex-none rounded-t-[10px] rounded-b-[4px]", item.hasEntries ? cn("motion-size min-h-[3px]", barClass(item, month)) : "h-[3px] bg-track")}
              style={item.hasEntries ? { height: `${(item.earned / max) * SCALE}px` } : undefined}
            />
          </div>
          <span className={cn("pt-2 text-[13px] sm:text-[14px]", nameClass(item, month))}>{shortName(item.month)}</span>
          <span className={cn("text-center text-[11px] leading-[1.3] @3xl:text-[12px]", leftClass(item.left))}>
            {describeLeft(item)}
          </span>
        </div>
      ))}
    </div>
  );
}

/** Card estreito: uma linha por mês com lançamento, sem rolagem de lado. */
function Rows({ months, month, max }: { months: YearMonth[]; month: MonthKey; max: number }) {
  return (
    <ul className="flex flex-col gap-3 @xl:hidden">
      {months
        .filter((item) => item.hasEntries)
        .map((item) => (
          <li key={item.month} aria-label={describeMonth(item)} className="flex flex-col gap-0.5">
            <span aria-hidden className="flex items-center gap-2.5">
              <span className={cn("w-8 flex-none text-[13px]", nameClass(item, month))}>{shortName(item.month)}</span>
              <span className="min-w-0 flex-1">
                <span className={cn("motion-size block h-4 min-w-1 rounded-[5px]", barClass(item, month))} style={{ width: `${(item.earned / max) * 100}%` }} />
              </span>
              <span className="money w-14 flex-none text-right text-[14px] font-bold text-ink">{whole.format(item.earned)}</span>
            </span>
            {describeLeft(item) && (
              <span aria-hidden className={cn("pl-[42px] text-[12.5px]", leftClass(item.left))}>
                {describeLeft(item)}
              </span>
            )}
          </li>
        ))}
    </ul>
  );
}

/** O ano do mês escolhido, no pé do card da projeção: quanto rendeu e o que sobrou depois das contas. */
export function YearSection({ summary, month }: YearSectionProps) {
  const { year, months, earned } = summary;
  const max = Math.max(1, ...months.map((item) => item.earned));

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="flex items-start gap-2.5 text-[17px] leading-[1.2] font-bold tracking-[-0.02em] text-ink sm:text-[19px]">
          <CalendarRange className="mt-[0.1em] h-[18px] w-[18px] flex-none" strokeWidth={2} aria-hidden />
          <span className="min-w-0 text-balance">
            Em {year} você ganhou {formatCurrencyBRL(earned)}
          </span>
        </h3>
        <p className="text-[14px] text-muted">
          <LeftSentence {...summary} />
        </p>
      </div>
      <Columns months={months} month={month} max={max} />
      <Rows months={months} month={month} max={max} />
    </section>
  );
}
