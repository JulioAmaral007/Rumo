"use client";

import { memo } from "react";
import { ScanLine, ShoppingCart } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { HouseSettings } from "@/types/house";
import type { MonthKey } from "@/types/month";

import { PurchaseForm } from "./purchase-form";

interface PurchaseEntryCardProps {
  month: MonthKey;
  today: string;
  people: HouseSettings["people"];
  /** Abre "Escanear nota": a foto da nota, lida pela IA. */
  onScan: () => void;
  className?: string;
}

/** O lançamento rápido de uma compra no cartão da casa. A descrição só aparece em Parcela e Outros. */
export const PurchaseEntryCard = memo(function PurchaseEntryCard({ month, today, people, onScan, className }: PurchaseEntryCardProps) {
  return (
    <Card className={cn("deep-scope @container flex flex-col gap-4 border-deep bg-deep text-on-deep", className)}>
      <h2 className="flex items-center gap-2.5 text-[20px] font-semibold text-ink">
        <ShoppingCart className="h-5 w-5" strokeWidth={1.8} aria-hidden />
        Lançar compra
      </h2>
      <PurchaseForm today={today} month={month} people={people} idPrefix="quick-purchase" isQuick />
      <Button variant="outline" onClick={onScan} className="w-full">
        <ScanLine className="h-4 w-4" aria-hidden />
        Escanear nota
      </Button>
    </Card>
  );
});
