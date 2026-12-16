"use client";

import { memo } from "react";
import { FileText, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import type { BillLine, HouseMonth } from "@/services/house-summary.service";

interface BillsCardProps {
  summary: HouseMonth;
  onNew: () => void;
  onEdit: (id: string) => void;
  className?: string;
}

interface RowProps {
  name: string;
  value: string;
  dot: string;
  tag?: { text: string; isWarning?: boolean };
  isSub?: boolean;
  isMuted?: boolean;
  /** Ausente nas linhas automáticas (cartão e caixinhas). */
  onClick?: () => void;
}

function Row({ name, value, dot, tag, isSub = false, isMuted = false, onClick }: RowProps) {
  const content = (
    <>
      <span className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1">
        <span aria-hidden className={cn("h-2 w-2 flex-none rounded-[2px]", isSub ? "bg-transparent" : dot)} />
        <span className={isSub ? "text-[13px] text-faint" : "text-[14px] font-medium text-ink"}>{name}</span>
        {tag && (
          <span
            className={cn(
              "whitespace-nowrap rounded-full bg-sunken px-2 py-0.5 text-[11px] font-semibold",
              tag.isWarning ? "text-bad" : "text-muted"
            )}
          >
            {tag.text}
          </span>
        )}
      </span>
      <strong
        className={cn(
          "money whitespace-nowrap",
          isSub ? "text-[13px] font-medium text-faint" : isMuted ? "text-[14px] text-faint" : "text-[14px] text-ink"
        )}
      >
        {value}
      </strong>
    </>
  );
  const className = cn(
    "flex w-full items-center justify-between gap-3 text-left",
    isSub ? "min-h-9 py-1.5 pl-[18px]" : "min-h-11 border-t border-line py-2.5"
  );

  return onClick ? (
    <button type="button" onClick={onClick} className={cn(className, "cursor-pointer hover:bg-ink/5")}>
      {content}
    </button>
  ) : (
    <div className={className}>{content}</div>
  );
}

const money = (value: number | null) => formatCurrencyBRL(value ?? 0);

function missingTag(line: BillLine) {
  return line.value === null ? { text: "conta não chegou", isWarning: true } : undefined;
}

/** As contas da casa no mês, as entradas que abatem e o que sobra para dividir. */
export const BillsCard = memo(function BillsCard({ summary, onNew, onEdit, className }: BillsCardProps) {
  const { expenses, incomes, invoice, saved, total, net } = summary;

  return (
    <Card className={cn("flex flex-col gap-4", className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="flex items-center gap-2.5 text-[20px] font-semibold text-ink">
            <FileText className="h-5 w-5" strokeWidth={1.8} aria-hidden />
            Contas da casa
          </h2>
          <p className="text-[13px] text-faint">Toque para editar o valor do mês</p>
        </div>
        <Button variant="outline" size="sm" onClick={onNew}>
          <Plus className="h-4 w-4" aria-hidden /> Conta
        </Button>
      </div>

      <div>
        <Row name="Cartão da casa" value={money(invoice)} dot="bg-parcel" tag={{ text: "da fatura" }} />
        {expenses.map((line) => (
          <div key={line.bill.id}>
            <Row
              name={line.bill.name}
              value={money(line.value)}
              dot="bg-surplus"
              tag={line.children.length === 0 ? missingTag(line) : undefined}
              isMuted={line.value === null}
              onClick={() => onEdit(line.bill.id)}
            />
            {line.children.map((child) => (
              <Row
                key={child.bill.id}
                name={child.bill.name}
                value={money(child.value)}
                dot="bg-surplus"
                isSub
                onClick={() => onEdit(child.bill.id)}
              />
            ))}
          </div>
        ))}
        <Row
          name="Caixinhas"
          value={money(saved)}
          dot="bg-lime"
          tag={saved === 0 ? { text: "nada guardado" } : undefined}
          isMuted={saved === 0}
        />
      </div>

      <p className="flex items-baseline justify-between border-t-2 border-line pt-3.5">
        <span className="text-[15px] font-semibold text-ink">Total da casa</span>
        <strong className="money text-[22px] text-ink">{formatCurrencyBRL(total)}</strong>
      </p>

      <div className="rounded-[16px] bg-sunken p-4">
        <h3 className="eyebrow mb-1">Entradas que abatem</h3>
        {incomes.length === 0 && (
          <p className="py-2 text-[13px] text-muted">
            Nenhuma. Em &quot;+ Conta&quot;, escolha Entrada para o que ajuda a pagar a casa.
          </p>
        )}
        {incomes.map((line) => (
          <Row
            key={line.bill.id}
            name={line.bill.name}
            value={line.value === null ? "Lançar" : `− ${formatCurrencyBRL(line.value)}`}
            dot="bg-slice-4"
            isMuted={line.value === null}
            onClick={() => onEdit(line.bill.id)}
          />
        ))}
      </div>

      <p className="flex items-baseline justify-between">
        <span className="text-[15px] text-muted">A dividir por 2</span>
        <strong className="money text-[18px] text-ink">{formatCurrencyBRL(net)}</strong>
      </p>
    </Card>
  );
});
