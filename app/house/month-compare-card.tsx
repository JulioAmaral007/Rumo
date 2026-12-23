"use client";

import { memo } from "react";
import { ChartColumn } from "lucide-react";

import { Card } from "@/components/ui/card";
import { CardTitle } from "@/components/ui/card-title";
import { dayMonthLabel, monthName } from "@/lib/month";
import { capitalize, cn, formatCurrencyBRL } from "@/lib/utils";
import type { ComparisonTable, MonthSnapshot } from "@/services/house-compare.service";

import { MonthCompareTable } from "./month-compare-table";

const list = new Intl.ListFormat("pt-BR");

interface MonthCompareCardProps {
  /** Do mais antigo ao mês na tela, só os que têm alguma conta. */
  history: MonthSnapshot[];
  table: ComparisonTable;
  /** A fatura do mês na tela ainda está aberta. */
  isOpen: boolean;
  today: string;
  className?: string;
}

/** O nome das contas com itens, se for uma só em todos os meses ("Cartão do pai"). */
function getGroupedLabel(history: MonthSnapshot[]): string {
  const names = new Set(
    history.flatMap((item) => item.summary.expenses.filter((line) => line.children.length > 0).map((line) => line.bill.name))
  );
  const [only] = names;
  return names.size === 1 && only ? only : "Contas com itens";
}

/** "Mês a mês": quanto a casa custou em cada um, em quê, e a tabela do que mudou. */
export const MonthCompareCard = memo(function MonthCompareCard({ history, table, isOpen, today, className }: MonthCompareCardProps) {
  const months = history.map((item) => item.month);
  const highest = Math.max(1, ...history.map((item) => item.summary.total));
  const [first, second] = months;
  const parts = [
    { key: "invoice", label: "Cartão da casa", color: "bg-asset-fii" },
    { key: "bills", label: "Contas e caixinhas", color: "bg-accent" },
    { key: "grouped", label: getGroupedLabel(history), color: "bg-asset-reserve" },
  ] as const;

  return (
    <Card className={cn("@container", className)}>
      <div className="flex flex-col gap-7">
        <CardTitle
          icon={ChartColumn}
          title="Mês a mês"
          subtitle={
            first && second
              ? `Quanto a casa custou e o que mudou. A diferença compara ${monthName(second)} com ${monthName(first)}.`
              : "Quanto a casa custou. A comparação aparece com contas em dois meses."
          }
          aside={
            table.missing.length > 0 && (
              <p className="rounded-[14px] bg-bad-soft px-4 py-2.5 text-[13px] font-semibold text-bad">
                {list.format([...new Set(table.missing.map((bill) => `${bill.name} sem valor em ${monthName(bill.month)}`))])}
              </p>
            )
          }
        />

        {history.length === 0 ? (
          <p className="py-10 text-center text-[13px] text-muted">Sem contas nestes meses.</p>
        ) : (
          <div className="grid gap-x-14 gap-y-8 @4xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            <div className="flex flex-col gap-4">
              <ul className="flex min-h-[260px] flex-1 items-stretch gap-3 sm:gap-5 @4xl:min-h-[400px]">
                {history.map((item, index) => {
                  const isLast = index === history.length - 1;
                  return (
                    <li key={item.month} className="flex min-w-0 flex-1 flex-col justify-end gap-2.5 text-center">
                      <span className="flex flex-col">
                        <strong className="money text-[14px] whitespace-nowrap text-ink sm:text-[16px]">
                          {formatCurrencyBRL(item.summary.total)}
                        </strong>
                        {isLast && isOpen && <span className="text-[12.5px] text-muted">até {dayMonthLabel(today)}</span>}
                      </span>
                      <span aria-hidden className="relative flex-1">
                        <span
                          className="motion-size absolute inset-x-0 bottom-0 flex flex-col gap-[3px] overflow-hidden rounded-[14px]"
                          style={{ height: `${(item.summary.total / highest) * 100}%` }}
                        >
                          {parts.map(
                            (part) =>
                              item[part.key] > 0 && (
                                <span key={part.key} className={cn("basis-0 rounded-[4px]", part.color)} style={{ flexGrow: item[part.key] }} />
                              )
                          )}
                        </span>
                      </span>
                      <span className={cn("text-[14px] text-ink sm:text-[15px]", isLast ? "font-bold" : "font-medium")}>
                        {capitalize(monthName(item.month))}
                      </span>
                      <span className="sr-only">
                        {parts.map((part) => `${part.label}: ${formatCurrencyBRL(item[part.key])}`).join("; ")}
                      </span>
                    </li>
                  );
                })}
              </ul>
              <ul className="flex flex-wrap gap-x-[18px] gap-y-1.5 text-[13px] text-muted">
                {parts.map((part) => (
                  <li key={part.key} className="flex items-center gap-2">
                    <span aria-hidden className={cn("h-2.5 w-2.5 flex-none rounded-[3px]", part.color)} />
                    {part.label}
                  </li>
                ))}
              </ul>
            </div>
            <div className="@container min-w-0">
              <MonthCompareTable table={table} months={months} />
            </div>
          </div>
        )}
      </div>
    </Card>
  );
});
