"use client";

import { useState } from "react";
import { ChevronRight, Flag } from "lucide-react";

import { Card, CardHeader } from "@/components/ui/card";
import { monthLabel, monthShortLabel, shiftMonth } from "@/lib/month";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import type { Insights, TimelineRow } from "@/types/expense";
import type { MonthKey } from "@/types/month";

import { MonthAxis, monthColumns, wholeCurrency } from "./chart-parts";

interface InstallmentsCardProps {
  insights: Insights;
  rows: TimelineRow[];
  /** Quantidade de meses desenhados, a partir de `today`. */
  count: number;
  today: MonthKey;
  selectedMonth: MonthKey;
  className?: string;
}

const ROW_LIMIT = 5;

function Stat({ label, value, detail, tone }: { label: string; value: string; detail: string; tone?: string }) {
  return (
    <div className="min-w-0 px-2.5 first:pl-0 last:pr-0">
      <dt className="truncate text-[11px] text-muted">{label}</dt>
      <dd className={cn("money truncate text-[16px] font-bold leading-snug", tone ?? "text-ink")}>{value}</dd>
      <dd className="truncate text-[11px] text-muted">{detail}</dd>
    </div>
  );
}

/** Uma barra por compra, do mês atual até a última parcela (bandeira). */
function Row({ row, count, selectedIndex }: { row: TimelineRow; count: number; selectedIndex: number }) {
  return (
    <li>
      <p className="flex items-baseline justify-between gap-2 text-[12.5px]">
        <span className="min-w-0 truncate font-medium text-ink">{row.name}</span>
        <span className="flex-none text-[11.5px] text-muted">
          <span className="money text-[12.5px] font-bold text-ink">{formatCurrencyBRL(row.amount)}</span>
          {" · "}
          {row.remaining === 1 ? "falta 1" : `faltam ${row.remaining}`} ·{" "}
          {row.continues ? "até " : ""}
          {monthShortLabel(row.lastMonth)}
        </span>
      </p>
      <div className="mt-0.5 grid h-3" style={monthColumns(count)} aria-hidden>
        {Array.from({ length: count }, (_, index) => {
          const filled = index >= row.startIndex && index <= row.endIndex;
          const isEnd = index === row.endIndex;
          return (
            <span
              key={index}
              className={cn("flex min-w-0 items-center px-px", index === selectedIndex && "bg-ink/[0.07]")}
            >
              <span
                className={cn(
                  "w-full",
                  filled ? "h-1.5 bg-parcel" : "h-px bg-line",
                  filled && index === row.startIndex && "rounded-l-full",
                  filled && isEnd && !row.continues && "rounded-r-full"
                )}
              />
              {isEnd && !row.continues && <Flag className="-ml-0.5 h-3 w-3 flex-none text-ink" strokeWidth={2.5} />}
              {isEnd && row.continues && (
                <ChevronRight className="-ml-1 h-3 w-3 flex-none text-ink" strokeWidth={2.5} />
              )}
            </span>
          );
        })}
      </div>
    </li>
  );
}

/** Tudo sobre as parcelas: quanto falta, quando o mês alivia e quando cada compra acaba. */
export function InstallmentsCard(props: InstallmentsCardProps) {
  const { insights, rows, count, today, selectedMonth, className } = props;
  const [showAll, setShowAll] = useState(false);
  const { openTotal, openCount, nextRelief, freeFrom } = insights;
  if (!nextRelief || !freeFrom) return null;

  const shown = showAll ? rows : rows.slice(0, ROW_LIMIT);
  const months = Array.from({ length: count }, (_, index) => shiftMonth(today, index));
  const selectedIndex = months.indexOf(selectedMonth);

  return (
    <Card id="parcelas" className={cn("flex flex-col", className)}>
      <CardHeader title="quando as parcelas acabam" />

      <dl className="grid grid-cols-3 divide-x divide-line">
        <Stat
          label="Falta pagar"
          value={wholeCurrency.format(openTotal)}
          detail={`em ${openCount} ${openCount === 1 ? "compra" : "compras"}`}
        />
        <Stat
          label={`Alívio em ${monthShortLabel(nextRelief.month)}`}
          value={wholeCurrency.format(nextRelief.amount)}
          tone="text-good"
          detail={`por mês · ${nextRelief.names.join(", ")}`}
        />
        <Stat label="Livre a partir de" value={monthShortLabel(freeFrom)} detail="sem compra nova" />
      </dl>
      <p className="sr-only">
        {`${formatCurrencyBRL(openTotal)} em parcelas abertas. Sem parcelas a partir de ${monthLabel(freeFrom)}.`}
      </p>

      {rows.length > 0 && (
        <div className="mt-3 border-t border-line pt-3 [--chart-gutter:0px]">
          <ul className="flex flex-col gap-2.5">
            {shown.map((row) => (
              <Row key={row.id} row={row} count={count} selectedIndex={selectedIndex} />
            ))}
          </ul>
          <MonthAxis months={months} selectedMonth={selectedMonth} />
        </div>
      )}

      {rows.length > ROW_LIMIT && (
        <button
          type="button"
          onClick={() => setShowAll((value) => !value)}
          className="mt-1 h-8 w-fit cursor-pointer self-center rounded-md px-3 text-[12px] font-semibold text-accent transition-colors hover:bg-accent/10"
        >
          {showAll ? "Mostrar menos" : `Ver todas (${rows.length})`}
        </button>
      )}
    </Card>
  );
}
