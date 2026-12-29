import { CalendarRange } from "lucide-react";

import { Card } from "@/components/ui/card";
import { CardTitle } from "@/components/ui/card-title";
import { monthName, parseMonthKey } from "@/lib/month";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import { LEFT_START } from "@/services/year.service";
import type { MonthKey } from "@/types/month";
import type { YearMonth, YearSummary } from "@/types/year";

interface YearCardProps {
  summary: YearSummary;
  /** O mês escolhido no topo: é a barra destacada. */
  month: MonthKey;
  className?: string;
}

/** Altura, em px, do maior ganho do ano: o número escrito em cima cabe no que sobra da coluna. */
const SCALE = 128;
const whole = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });
const shortName = (month: MonthKey) => monthName(month).slice(0, 3);
const countMonths = (count: number) => `${count} ${count === 1 ? "mês" : "meses"}`;

/** "sobrou 1.182", "faltou 90", "em andamento" ou, num mês sem as contas no app, nada. */
function describeLeft({ left, isOpen }: YearMonth): string | null {
  if (left === null) return isOpen ? "em andamento" : null;
  return `${left < 0 ? "faltou" : "sobrou"} ${whole.format(Math.abs(left))}`;
}

/** De que meses é a sobra: "desde dezembro" quando antes deles há ganho sem as contas. */
function describeLeftTotal({ months, leftMonths, expenses, left }: YearSummary): string {
  if (left === null) {
    return months.some((item) => item.isOpen)
      ? "aparece quando o ciclo em andamento fechar"
      : `conta a partir de ${monthName(LEFT_START)} de ${parseMonthKey(LEFT_START).year}`;
  }
  const first = months.find((item) => item.left !== null);
  const isPartial = months.some((item) => item.hasEntries && !item.isOpen && item.left === null);
  const period = isPartial && first ? `desde ${monthName(first.month)}` : `em ${countMonths(leftMonths)} ${leftMonths === 1 ? "fechado" : "fechados"}`;
  return `${period}, depois de ${formatCurrencyBRL(expenses)} em contas`;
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
    <div className="hidden gap-2 @3xl:flex">
      {months.map((item) => (
        <div key={item.month} role="img" aria-label={describeMonth(item)} className="flex min-w-0 flex-1 flex-col items-center">
          <div className="flex h-40 w-full flex-col items-center justify-end gap-1.5">
            {item.hasEntries && <span className="money text-[14px] font-bold text-ink">{whole.format(item.earned)}</span>}
            <span
              className={cn("w-full flex-none rounded-t-[10px] rounded-b-[4px]", item.hasEntries ? cn("motion-size min-h-[3px]", barClass(item, month)) : "h-[3px] bg-track")}
              style={item.hasEntries ? { height: `${(item.earned / max) * SCALE}px` } : undefined}
            />
          </div>
          <span className={cn("pt-2 text-[14px]", nameClass(item, month))}>{shortName(item.month)}</span>
          <span className={cn("text-center text-[12px] leading-[1.3]", leftClass(item.left))}>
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
    <ul className="flex flex-col gap-3 @3xl:hidden">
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

function Figure({ label, value, detail, isBad = false }: { label: string; value: string; detail: string; isBad?: boolean }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <dt className="text-[13px] text-muted">{label}</dt>
      <dd className={cn("money text-[19px] font-bold sm:text-[22px]", isBad ? "text-bad" : "text-ink")}>{value}</dd>
      <dd className="text-[13px] text-muted">{detail}</dd>
    </div>
  );
}

/** O ano do mês escolhido: quanto rendeu e o que sobrou depois das contas. */
export function YearCard({ summary, month, className }: YearCardProps) {
  const { year, months, earned, left } = summary;
  const max = Math.max(1, ...months.map((item) => item.earned));

  return (
    <Card className={cn("@container flex flex-col gap-6", className)}>
      <CardTitle
        icon={CalendarRange}
        title={`Em ${year} você ganhou ${formatCurrencyBRL(earned)}`}
        subtitle="Cada mês é o ciclo do salário que fecha nele. Mês sem lançamento fica de fora."
      />
      <dl>
        <Figure
          label={left !== null && left < 0 ? "Faltou" : "Sobrou"}
          value={left === null ? "–" : formatCurrencyBRL(Math.abs(left))}
          detail={describeLeftTotal(summary)}
          isBad={left !== null && left < 0}
        />
      </dl>
      <Columns months={months} month={month} max={max} />
      <Rows months={months} month={month} max={max} />
    </Card>
  );
}
