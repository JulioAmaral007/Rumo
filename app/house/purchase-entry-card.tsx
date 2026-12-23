"use client";

import { memo } from "react";
import { ScanLine, ShoppingCart } from "lucide-react";

import { Card } from "@/components/ui/card";
import { dayMonthLabel } from "@/lib/month";
import { cn } from "@/lib/utils";
import type { Pace } from "@/services/house-compare.service";
import type { HouseSettings } from "@/types/house";
import type { MonthKey } from "@/types/month";

import { EntryPace } from "./entry-pace";
import { PurchaseForm } from "./purchase-form";

interface PurchaseEntryCardProps {
  month: MonthKey;
  today: string;
  people: HouseSettings["people"];
  pace: Pace;
  isOpen: boolean;
  cycleEnd: string;
  /** Abre "Escanear nota": a foto da nota, lida pela IA. */
  onScan: () => void;
  className?: string;
}

/**
 * O lançamento rápido de uma compra no cartão da casa, no card lima, com o ritmo do cartão no pé. A descrição só
 * aparece em Parcela e Outros.
 */
export const PurchaseEntryCard = memo(function PurchaseEntryCard({
  month,
  today,
  people,
  pace,
  isOpen,
  cycleEnd,
  onScan,
  className,
}: PurchaseEntryCardProps) {
  return (
    <Card className={cn("lime-scope @container flex flex-col gap-3.5 bg-lime text-ink lg:p-6", className)}>
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[15px] font-medium">Hoje, {dayMonthLabel(today)}</p>
          {/* Caminho alternativo, então é só contorno e não compete com o botão de lançar. */}
          <button
            type="button"
            onClick={onScan}
            className="flex min-h-11 flex-none cursor-pointer items-center gap-2 rounded-full px-4 text-[13px] font-semibold text-ink ring-[1.5px] ring-ink ring-inset transition-colors hover:bg-raised"
          >
            <ScanLine className="h-4 w-4" aria-hidden />
            Escanear nota
          </button>
        </div>
        <h2 className="flex items-start gap-2.5 text-[25px] leading-[1.05] font-bold tracking-[-0.035em] sm:text-[28px]">
          <ShoppingCart className="mt-[0.08em] h-6 w-6 flex-none" strokeWidth={2} aria-hidden />
          <span className="min-w-0 text-balance">Comprou algo para a casa?</span>
        </h2>
      </div>
      <PurchaseForm today={today} month={month} people={people} idPrefix="quick-purchase" isQuick />
      <EntryPace pace={pace} isOpen={isOpen} cycleEnd={cycleEnd} />
    </Card>
  );
});
