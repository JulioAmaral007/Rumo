"use client";

import { memo } from "react";

import { Button } from "@/components/ui/button";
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
  /** O mês do calendário, o padrão da página. */
  currentMonth: MonthKey;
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
  currentMonth,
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
    <div className={cn("flex flex-wrap items-start justify-between gap-x-6 gap-y-3", className)}>
      {/* Como nas outras páginas, direto sobre o mapa; o halo da cor das ruas o separa dos prédios atrás. */}
      <div className="flex flex-wrap items-center gap-3 max-sm:w-full">
        <MonthSwitcher
          month={month}
          onMonthChange={onMonthChange}
          className="max-sm:w-full [&_h1]:[text-shadow:0_0_10px_var(--map-street),0_0_20px_var(--map-street)]"
        />
        {month !== currentMonth && (
          <Button size="sm" variant="soft" onClick={() => onMonthChange(currentMonth)}>
            Mês atual
          </Button>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-3 rounded-[28px] bg-surface p-1 shadow-float max-sm:w-full max-sm:justify-center">
        <p className="px-4 text-[14px] text-muted max-sm:pt-2 max-sm:text-center max-sm:text-balance">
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
