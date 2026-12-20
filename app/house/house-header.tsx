"use client";

import { memo } from "react";

import { SegmentedControl } from "@/components/ui/segmented-control";
import { dayMonthLabel } from "@/lib/month";
import { cn } from "@/lib/utils";
import type { HouseSettings } from "@/types/house";
import type { MonthKey } from "@/types/month";

import { MonthSwitcher } from "../_dashboard/month-switcher";

/** A parte da página aberta: o mês na tela, o comparativo entre meses ou as notas fiscais lidas. */
export type HouseTab = "month" | "history" | "receipts";

const TAB_OPTIONS = [
  { value: "month", label: "Este mês" },
  { value: "history", label: "Mês a mês" },
  { value: "receipts", label: "Notas fiscais" },
] as const satisfies readonly { value: HouseTab; label: string }[];

const PERIOD_OPTIONS = [
  { value: 3, label: "3 meses" },
  { value: 6, label: "6 meses" },
  { value: 12, label: "12 meses" },
] as const;

interface HouseHeaderProps {
  people: HouseSettings["people"];
  month: MonthKey;
  onMonthChange: (month: MonthKey) => void;
  tab: HouseTab;
  onTabChange: (tab: HouseTab) => void;
  /** Quantas faturas o comparativo e as notas olham (3, 6 ou 12). */
  period: number;
  onPeriodChange: (period: number) => void;
  isOpen: boolean;
  /** O último dia da fatura do mês ("YYYY-MM-DD"). */
  cycleEnd: string;
  /** A data da compra mais recente da fatura, se houver. */
  lastPurchase: string | undefined;
  className?: string;
}

/**
 * O topo da casa: o mês (o único seletor, que todos os cards seguem), as abas e, conforme a aba, a situação da fatura
 * ou o período do comparativo.
 */
export const HouseHeader = memo(function HouseHeader({
  people,
  month,
  onMonthChange,
  tab,
  onTabChange,
  period,
  onPeriodChange,
  isOpen,
  cycleEnd,
  lastPurchase,
  className,
}: HouseHeaderProps) {
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-x-6 gap-y-4", className)}>
      <div className="flex min-w-0 flex-col gap-1.5 max-sm:w-full max-sm:items-center max-sm:text-center">
        <p className="eyebrow">
          Casa · contas divididas entre {people[0]} e {people[1]}
        </p>
        <MonthSwitcher month={month} onMonthChange={onMonthChange} compact />
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3 max-sm:w-full">
        <SegmentedControl options={TAB_OPTIONS} value={tab} onChange={onTabChange} aria-label="Parte da página" />
        {tab === "month" ? (
          <p className="flex items-center gap-2.5 rounded-full border border-line bg-surface px-4 py-2.5 text-[13px] text-muted">
            <span aria-hidden className={cn("h-2 w-2 flex-none rounded-full", isOpen ? "bg-bad" : "bg-surplus")} />
            {isOpen ? `Fatura aberta até ${dayMonthLabel(cycleEnd)}` : "Fatura fechada"}
            {lastPurchase && ` · última compra em ${dayMonthLabel(lastPurchase)}`}
          </p>
        ) : (
          <SegmentedControl aria-label="Período" options={PERIOD_OPTIONS} value={period} onChange={onPeriodChange} />
        )}
      </div>
    </div>
  );
});
