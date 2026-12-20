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
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2.5 text-[20px] font-semibold text-ink">
          <ShoppingCart className="h-5 w-5" strokeWidth={1.8} aria-hidden />
          Lançar compra
        </h2>
        {/* Caminho alternativo, então fica no canto e não compete com o botão de lançar. Só o ícone abaixo de 20rem. */}
        <Button variant="outline" onClick={onScan} aria-label="Escanear nota" className="px-3.5 text-[13px] @xs:px-4">
          <ScanLine className="h-4 w-4" aria-hidden />
          <span className="hidden @xs:inline">Escanear nota</span>
        </Button>
      </div>
      <PurchaseForm today={today} month={month} people={people} idPrefix="quick-purchase" isQuick />
    </Card>
  );
});
