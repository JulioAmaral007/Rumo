"use client";

import { memo } from "react";
import { ScanLine } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface ReceiptsEmptyCardProps {
  /** Abre "Escanear nota": a foto da nota, lida pela IA. */
  onScan: () => void;
  className?: string;
}

/** A aba "Notas fiscais" antes da primeira nota: o que ela vai mostrar e como começar. */
export const ReceiptsEmptyCard = memo(function ReceiptsEmptyCard({ onScan, className }: ReceiptsEmptyCardProps) {
  return (
    <Card className={cn("flex flex-col items-center gap-4 py-12 text-center", className)}>
      <span className="grid h-12 w-12 place-items-center rounded-full bg-lime-soft text-good">
        <ScanLine className="h-6 w-6" strokeWidth={1.8} aria-hidden />
      </span>
      <div className="flex max-w-md flex-col gap-1.5">
        <h2 className="text-[17px] font-semibold text-ink">Nenhuma nota lida ainda</h2>
        <p className="text-[13px] text-muted">
          Fotografe a nota do mercado e aqui aparecem o que mais pesa, os gastos por tipo de produto, os preços que mudaram e
          a comparação entre mercados.
        </p>
      </div>
      <Button onClick={onScan}>
        <ScanLine className="h-4 w-4" aria-hidden />
        Escanear nota
      </Button>
    </Card>
  );
});
