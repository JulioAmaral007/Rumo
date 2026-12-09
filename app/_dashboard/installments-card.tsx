"use client";

import { useState } from "react";

import { CalendarClock, Clock, Hourglass, ArrowDownWideNarrow, type LucideIcon } from "lucide-react";

import { BigMoney } from "@/components/ui/big-money";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { SortButton } from "@/components/ui/sort-button";
import { monthLabel, monthShortLabel, shiftMonth } from "@/lib/month";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import { sortTimeline, type TimelineOrder } from "@/services/expense.service";
import type { Insights, TimelineRow } from "@/types/expense";
import type { MonthKey } from "@/types/month";

import { MonthAxis, monthColumns } from "./chart-parts";

interface InstallmentsCardProps {
  insights: Insights;
  rows: TimelineRow[];
  /** Quantidade de meses desenhados, a partir de `month`. */
  count: number;
  /** O mês escolhido no topo: a linha do tempo começa nele. */
  month: MonthKey;
  className?: string;
}

const ROW_LIMIT = 5;

const ORDER_OPTIONS = [
  { value: "end", label: "Acaba primeiro", icon: CalendarClock },
  { value: "amount", label: "Maior parcela", icon: ArrowDownWideNarrow },
  { value: "remaining", label: "Mais parcelas", icon: Hourglass },
] as const satisfies readonly { value: TimelineOrder; label: string; icon: LucideIcon }[];

function Stat({ label, value, detail }: { label: string; value: React.ReactNode; detail: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-[13px] text-muted">{label}</dt>
      <dd className="display mt-0.5 text-[25px] leading-tight text-ink">{value}</dd>
      <dd className="text-[12px] break-words text-muted">{detail}</dd>
    </div>
  );
}

/** Uma barra por compra, do mês escolhido (a primeira coluna) até a última parcela (a ponta arredondada). */
function Row({ row, count }: { row: TimelineRow; count: number }) {
  return (
    <li>
      <p className="flex flex-wrap items-baseline justify-between gap-x-3">
        <span className="min-w-0 truncate text-[14px] font-semibold text-ink">{row.name}</span>
        <span className="text-[13px] text-muted">
          <span className="money">{formatCurrencyBRL(row.amount)}</span>
          {" · "}
          {row.remaining === 1 ? "falta 1" : `faltam ${row.remaining}`} ·{" "}
          {row.continues ? "até " : ""}
          {monthShortLabel(row.lastMonth)}
        </span>
      </p>
      <div className="mt-2.5 grid h-3.5 overflow-hidden rounded-[7px] bg-sunken" style={monthColumns(count)} aria-hidden>
        {Array.from({ length: count }, (_, index) => {
          const filled = index >= row.startIndex && index <= row.endIndex;
          return (
            <span
              key={index}
              // A fresta da cor do card separa um mês do outro. Quem continua depois da janela não arredonda.
              className={cn(
                "min-w-0 border-surface",
                index < count - 1 && "border-r-2",
                filled && "bg-parcel",
                filled && index === row.startIndex && "rounded-l-[7px]",
                filled && index === row.endIndex && !row.continues && "rounded-r-[7px]"
              )}
            />
          );
        })}
      </div>
    </li>
  );
}

/** Tudo sobre as parcelas: quanto falta, quando o mês alivia e quando cada compra acaba. */
export function InstallmentsCard(props: InstallmentsCardProps) {
  const { insights, rows, count, month, className } = props;
  const [showAll, setShowAll] = useState(false);
  const [order, setOrder] = useState<TimelineOrder>("end");
  const { openTotal, openCount, nextRelief, freeFrom } = insights;
  if (!nextRelief || !freeFrom) return null;

  // A ordem vem antes do corte: "Valor" mostra as cinco maiores, não as cinco primeiras reordenadas.
  const ordered = sortTimeline(rows, order);
  const shown = showAll ? ordered : ordered.slice(0, ROW_LIMIT);
  const months = Array.from({ length: count }, (_, index) => shiftMonth(month, index));

  return (
    <Card id="parcelas" className={cn("flex flex-col", className)}>
      <CardHeader variant="panel" icon={Clock} title="Quando as parcelas acabam">
        {rows.length > 1 && <SortButton subject="compras parceladas" options={ORDER_OPTIONS} value={order} onChange={setOrder} />}
      </CardHeader>

      <dl className="grid grid-cols-[repeat(auto-fit,minmax(min(118px,100%),1fr))] gap-x-4 gap-y-3.5">
        <Stat
          label="Falta pagar"
          value={<BigMoney value={openTotal} />}
          detail={`em ${openCount} ${openCount === 1 ? "compra" : "compras"}`}
        />
        <Stat
          label={`Alívio em ${monthShortLabel(nextRelief.month)}`}
          value={<BigMoney value={nextRelief.amount} />}
          detail={`por mês · ${nextRelief.names.join(", ")}`}
        />
        <Stat label="Livre a partir de" value={monthShortLabel(freeFrom)} detail="sem compra nova" />
      </dl>
      <p className="sr-only">
        {`${formatCurrencyBRL(openTotal)} em parcelas abertas. Sem parcelas a partir de ${monthLabel(freeFrom)}.`}
      </p>

      {rows.length > 0 && (
        <div className="mt-6 [--chart-gutter:0px]">
          <ul className="flex flex-col gap-[18px]">
            {shown.map((row) => (
              <Row key={row.id} row={row} count={count} />
            ))}
          </ul>
          <MonthAxis months={months} selectedMonth={month} />
        </div>
      )}

      {rows.length > ROW_LIMIT && (
        <Button variant="ghost" size="sm" onClick={() => setShowAll((value) => !value)} className="mt-3 self-center">
          {showAll ? "Mostrar menos" : `Ver todas (${rows.length})`}
        </Button>
      )}
    </Card>
  );
}
