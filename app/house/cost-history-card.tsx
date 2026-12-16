"use client";

import { memo } from "react";

import { Card } from "@/components/ui/card";
import { monthName, monthShortLabel } from "@/lib/month";
import { capitalize, cn, formatCurrencyBRL, round2 } from "@/lib/utils";
import type { MonthSnapshot } from "@/services/house-compare.service";

/** Até aqui cabe o valor escrito sobre cada coluna; com mais meses, os números vão para uma lista. */
const LABELLED_COLUMNS = 3;

const PARTS = [
  { key: "invoice", label: "Cartão da casa", color: "bg-parcel/70" },
  { key: "bills", label: "Contas", color: "bg-accent" },
  { key: "grouped", label: "Contas com itens", color: "bg-slice-4" },
] as const;

const signed = (value: number) => `${value > 0 ? "+" : "−"}${formatCurrencyBRL(Math.abs(value))}`;

interface CostHistoryCardProps {
  history: MonthSnapshot[];
  /** A fatura do último mês ainda está aberta. */
  isOpen: boolean;
  className?: string;
}

/** Quanto a casa custou em cada mês, em quê, e a diferença para o anterior. */
export const CostHistoryCard = memo(function CostHistoryCard({ history, isOpen, className }: CostHistoryCardProps) {
  const highest = Math.max(1, ...history.map((item) => item.summary.total));
  const isLabelled = history.length <= LABELLED_COLUMNS;
  const rows = history.map((item, index) => ({
    ...item,
    difference: index > 0 ? round2(item.summary.total - (history[index - 1]?.summary.total ?? 0)) : null,
    isPartial: isOpen && index === history.length - 1,
  }));

  return (
    <Card className={cn("flex flex-col gap-4", className)}>
      <div className="flex flex-col gap-1">
        <h3 className="text-[20px] font-semibold text-ink">Quanto a casa custou</h3>
        <p className="text-[13px] text-faint">Total do mês e a diferença para o mês anterior</p>
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-muted">
        {PARTS.map((part) => (
          <li key={part.key} className="flex items-center gap-1.5">
            <span aria-hidden className={cn("h-2.5 w-2.5 rounded-[3px]", part.color)} />
            {part.label}
          </li>
        ))}
      </ul>

      {history.length === 0 ? (
        <p className="py-10 text-center text-[13px] text-muted">Sem contas nestes meses.</p>
      ) : (
        <div className="flex flex-1 items-end justify-around gap-2">
          {rows.map((item) => (
            <div key={item.month} className="flex min-w-0 max-w-28 flex-1 flex-col items-center gap-1.5">
              {isLabelled && (
                <>
                  <strong className="money text-[14px] text-ink sm:text-[16px]">{formatCurrencyBRL(item.summary.total)}</strong>
                  <span className={cn("text-center text-[11px]", item.difference !== null && item.difference > 0 ? "text-bad" : "text-good")}>
                    {item.difference === null ? " " : signed(item.difference)}
                  </span>
                </>
              )}
              <div aria-hidden className="flex h-44 w-full max-w-20 flex-col justify-end gap-0.5">
                {PARTS.map((part) => (
                  <span
                    key={part.key}
                    className={cn("w-full rounded-[5px] motion-size", part.color)}
                    style={{ height: `${(item[part.key] / highest) * 100}%` }}
                  />
                ))}
              </div>
              <span className="text-[12px] text-muted">
                {isLabelled ? capitalize(monthName(item.month)) : monthShortLabel(item.month).slice(0, 3)}
              </span>
              {isLabelled && item.isPartial && <span className="text-[11px] text-faint">parcial</span>}
            </div>
          ))}
        </div>
      )}

      {history.length > 0 && (
        <ul
          className={cn(
            "grid gap-2",
            isLabelled ? "grid-cols-[repeat(auto-fit,minmax(150px,1fr))]" : "grid-cols-1"
          )}
        >
          {rows.map((item) => (
            <li
              key={item.month}
              className={cn(
                "rounded-[14px] bg-sunken px-3.5 py-2.5",
                !isLabelled && "flex flex-wrap items-baseline justify-between gap-x-3"
              )}
            >
              <p className="text-[12px] text-muted">
                Cada um {item.isPartial ? "paga" : "pagou"} em {monthName(item.month)}
              </p>
              <strong className="money text-[16px] text-ink">{formatCurrencyBRL(item.summary.share)}</strong>
              {!isLabelled && (
                <span className="money text-[12px] text-faint">
                  casa {formatCurrencyBRL(item.summary.total)}
                  {item.difference !== null && ` (${signed(item.difference)})`}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
});
