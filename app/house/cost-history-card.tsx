"use client";

import { memo } from "react";
import { House } from "lucide-react";

import { Card } from "@/components/ui/card";
import { monthName } from "@/lib/month";
import { capitalize, cn, formatCurrencyBRL, round2 } from "@/lib/utils";
import type { MonthSnapshot } from "@/services/house-compare.service";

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
  const rows = history.map((item, index) => ({
    ...item,
    difference: index > 0 ? round2(item.summary.total - (history[index - 1]?.summary.total ?? 0)) : null,
    isPartial: isOpen && index === history.length - 1,
  }));

  return (
    <Card className={cn("flex flex-col gap-4", className)}>
      <div className="flex flex-col gap-1">
        <h3 className="flex items-center gap-2.5 text-[20px] font-semibold text-ink">
          <House className="h-5 w-5" strokeWidth={1.8} aria-hidden />
          Quanto a casa custou
        </h3>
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
        // Com poucos meses as linhas se espalham pela altura do card ao lado.
        <ul className="flex flex-1 flex-col justify-around gap-3">
          {rows.map((item) => (
            <li key={item.month} className="flex flex-col gap-1.5">
              <p className="flex items-baseline justify-between gap-3">
                <span className="text-[14px] font-semibold text-ink">
                  {capitalize(monthName(item.month))}
                  {item.isPartial && <span className="ml-2 text-[11px] font-normal text-faint">parcial</span>}
                </span>
                <strong className="money text-[16px] text-ink">{formatCurrencyBRL(item.summary.total)}</strong>
              </p>
              <div aria-hidden className="flex h-5 gap-0.5">
                {PARTS.map((part) => (
                  <span
                    key={part.key}
                    className={cn("h-full rounded-[5px] motion-size", part.color)}
                    style={{ width: `${(item[part.key] / highest) * 100}%` }}
                  />
                ))}
              </div>
              <p className="flex flex-wrap justify-between gap-x-3 text-[12px] text-muted">
                <span>
                  Cada um {item.isPartial ? "paga" : "pagou"}{" "}
                  <span className="money font-semibold text-ink">{formatCurrencyBRL(item.summary.share)}</span>
                </span>
                {item.difference !== null && item.difference !== 0 && (
                  <span className={cn("money", item.difference > 0 ? "text-bad" : "text-good")}>
                    {signed(item.difference)} que no mês anterior
                  </span>
                )}
              </p>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
});
