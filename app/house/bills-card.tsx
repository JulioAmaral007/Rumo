"use client";

import { memo } from "react";
import { CreditCard, FileText, PiggyBank, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import type { HouseMonth } from "@/services/house-summary.service";

import { BillGroupTile, BillTile } from "./bill-tile";

interface BillsCardProps {
  summary: HouseMonth;
  onNew: () => void;
  onEdit: (id: string) => void;
  className?: string;
}

/** Ladrilhos de ~8,5rem: dois por linha no celular de 360px, três ou quatro com o card mais largo. */
const GRID_CLASS = "grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-2";

/** As contas da casa no mês, em ladrilhos, as entradas que abatem e o que sobra para dividir. */
export const BillsCard = memo(function BillsCard({ summary, onNew, onEdit, className }: BillsCardProps) {
  const { expenses, incomes, invoice, saved, total, net } = summary;

  return (
    // Do `lg` para cima a altura é a das caixinhas ao lado: só os ladrilhos rolam.
    <Card className={cn("flex flex-col gap-3 lg:min-h-[24rem] lg:[contain:size]", className)}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2.5 text-[20px] font-semibold text-ink">
          <FileText className="h-5 w-5" strokeWidth={1.8} aria-hidden />
          Contas da casa
        </h2>
        <Button variant="outline" size="sm" onClick={onNew}>
          <Plus className="h-4 w-4" aria-hidden /> Conta
        </Button>
      </div>

      <div className="scroll-pill flex flex-col gap-4 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:pr-2">
        <div className={GRID_CLASS}>
          <BillTile name="Cartão da casa" value={invoice} icon={CreditCard} />
          {expenses.map((line) =>
            line.children.length > 0 ? (
              <BillGroupTile key={line.bill.id} line={line} onEdit={onEdit} />
            ) : (
              <BillTile key={line.bill.id} name={line.bill.name} value={line.value} onClick={() => onEdit(line.bill.id)} />
            )
          )}
          <BillTile name="Caixinhas" value={saved} icon={PiggyBank} />
        </div>

        {incomes.length > 0 && (
          <section className="flex flex-col gap-2">
            <h3 className="eyebrow text-faint">Abatem antes de dividir</h3>
            <div className={GRID_CLASS}>
              {incomes.map((line) => (
                <BillTile
                  key={line.bill.id}
                  name={line.bill.name}
                  value={line.value}
                  isIncome
                  onClick={() => onEdit(line.bill.id)}
                />
              ))}
            </div>
          </section>
        )}
      </div>

      <div className="mt-auto flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-t border-line pt-3">
        <p className="text-[13px] text-muted">
          Total <span className="money">{formatCurrencyBRL(total)}</span>
        </p>
        <p className="flex items-baseline gap-2 text-[13px] text-muted">
          A dividir por 2 <strong className="money text-[20px] text-ink">{formatCurrencyBRL(net)}</strong>
        </p>
      </div>
    </Card>
  );
});
