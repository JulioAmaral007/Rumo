"use client";

import { memo } from "react";

import { SegmentedControl } from "@/components/ui/segmented-control";
import { dayLabel, dayMonthLabel, monthName } from "@/lib/month";
import { cn } from "@/lib/utils";
import type { MonthKey } from "@/types/month";

import { MonthSwitcher } from "../_dashboard/month-switcher";

/** A parte da página aberta: o mês na tela ou as notas fiscais lidas. */
export type HouseTab = "month" | "receipts";

const TAB_OPTIONS = [
  { value: "month", label: "Este mês" },
  { value: "receipts", label: "Notas fiscais" },
] as const satisfies readonly { value: HouseTab; label: string }[];

const PERIOD_OPTIONS = [
  { value: 3, label: "3 meses" },
  { value: 6, label: "6 meses" },
  { value: 12, label: "12 meses" },
] as const;

interface HouseHeaderProps {
  month: MonthKey;
  onMonthChange: (month: MonthKey) => void;
  tab: HouseTab;
  onTabChange: (tab: HouseTab) => void;
  /** Quantas faturas as notas olham (3, 6 ou 12). */
  period: number;
  onPeriodChange: (period: number) => void;
  today: string;
  isOpen: boolean;
  /** O último dia da fatura do mês ("YYYY-MM-DD"). */
  cycleEnd: string;
  className?: string;
}

/**
 * O topo da casa: o mês (o único seletor, que todos os cards seguem), o dia de hoje com o fechamento da fatura, as
 * abas e, nas notas, o período.
 */
export const HouseHeader = memo(function HouseHeader({
  month,
  onMonthChange,
  tab,
  onTabChange,
  period,
  onPeriodChange,
  today,
  isOpen,
  cycleEnd,
  className,
}: HouseHeaderProps) {
  return (
    <div className={cn("flex flex-wrap items-center justify-between gap-x-6 gap-y-3.5", className)}>
      <MonthSwitcher month={month} onMonthChange={onMonthChange} className="max-sm:w-full" />
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <p className="text-[14px] text-muted">
          {dayLabel(today)}.{" "}
          {isOpen
            ? `A fatura do cartão fecha em ${dayMonthLabel(cycleEnd)}.`
            : `A fatura de ${monthName(month)} fechou em ${dayMonthLabel(cycleEnd)}.`}
        </p>
        <SegmentedControl options={TAB_OPTIONS} value={tab} onChange={onTabChange} onPage aria-label="Parte da página" />
        {tab === "receipts" && (
          <SegmentedControl aria-label="Período" options={PERIOD_OPTIONS} value={period} onChange={onPeriodChange} onPage />
        )}
      </div>
    </div>
  );
});
