"use client";

import { memo } from "react";
import { FileText, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import type { HouseMonth } from "@/services/house-summary.service";

interface BillsCardProps {
  summary: HouseMonth;
  onNew: () => void;
  onEdit: (id: string) => void;
  className?: string;
}

interface RowProps {
  name: string;
  value: string;
  /** Aviso ao lado do nome ("não chegou"). */
  warning?: string;
  isSub?: boolean;
  isMuted?: boolean;
  isIncome?: boolean;
  /** Ausente nas linhas automáticas (cartão e caixinhas). */
  onClick?: () => void;
}

function Row({ name, value, warning, isSub = false, isMuted = false, isIncome = false, onClick }: RowProps) {
  const content = (
    <>
      <span className="flex min-w-0 flex-wrap items-baseline gap-x-2">
        <span className={isSub ? "text-[13px] text-faint" : "text-[14px] text-ink"}>{name}</span>
        {warning && <span className="text-[11px] font-semibold text-bad">{warning}</span>}
      </span>
      <span
        className={cn(
          "money whitespace-nowrap",
          isSub ? "text-[13px]" : "text-[14px] font-semibold",
          isSub || isMuted ? "text-faint" : isIncome ? "text-good" : "text-ink"
        )}
      >
        {value}
      </span>
    </>
  );
  const className = cn("flex w-full items-center justify-between gap-3 text-left", isSub ? "min-h-8 pl-3" : "min-h-10");

  return onClick ? (
    <button type="button" onClick={onClick} className={cn(className, "cursor-pointer rounded-[8px] hover:bg-ink/5")}>
      {content}
    </button>
  ) : (
    <div className={className}>{content}</div>
  );
}

const money = (value: number | null) => formatCurrencyBRL(value ?? 0);

/** As contas da casa no mês, as entradas que abatem e o que sobra para dividir. */
export const BillsCard = memo(function BillsCard({ summary, onNew, onEdit, className }: BillsCardProps) {
  const { expenses, incomes, invoice, saved, total, net } = summary;

  return (
    // Do `lg` para cima a altura é a das caixinhas ao lado: só a lista rola.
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

      <div className="scroll-pill lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:pr-2">
        <Row name="Cartão da casa" value={money(invoice)} />
        {expenses.map((line) => (
          <div key={line.bill.id}>
            <Row
              name={line.bill.name}
              value={money(line.value)}
              warning={line.children.length === 0 && line.value === null ? "não chegou" : undefined}
              isMuted={line.value === null}
              onClick={() => onEdit(line.bill.id)}
            />
            {line.children.map((child) => (
              <Row key={child.bill.id} name={child.bill.name} value={money(child.value)} isSub onClick={() => onEdit(child.bill.id)} />
            ))}
          </div>
        ))}
        <Row name="Caixinhas" value={money(saved)} isMuted={saved === 0} />
        {incomes.map((line) => (
          <Row
            key={line.bill.id}
            name={line.bill.name}
            value={line.value === null ? "Lançar" : `− ${formatCurrencyBRL(line.value)}`}
            isMuted={line.value === null}
            isIncome
            onClick={() => onEdit(line.bill.id)}
          />
        ))}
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
