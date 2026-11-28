import { Plus, ReceiptText } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { monthName } from "@/lib/month";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import type { MonthSummary, Occurrence } from "@/types/expense";

import { ExpenseRow } from "./expense-row";
import { PaymentTrail } from "./payment-trail";

interface MonthExpensesCardProps {
  summary: MonthSummary;
  onAddExpense: () => void;
  /** Ainda não há nenhum gasto cadastrado, em mês nenhum. */
  isFirstUse: boolean;
}

interface GroupProps {
  title: string;
  dotClassName: string;
  total: number;
  occurrences: Occurrence[];
}

function Group({ title, dotClassName, total, occurrences }: GroupProps) {
  if (occurrences.length === 0) return null;

  return (
    <div className="mt-4 first:mt-0">
      <div className="flex items-center justify-between gap-3 px-1 pb-1.5">
        <h3 className="flex items-center gap-2.5 text-[13px] font-medium text-ink">
          <span className={cn("h-2 w-2 rounded-[2px]", dotClassName)} />
          {title}
        </h3>
        {/* O recuo alinha o subtotal com os valores, que têm os botões à direita. */}
        <span className="money text-[13px] text-muted [@media(hover:hover)]:@md:mr-16.5">{formatCurrencyBRL(total)}</span>
      </div>
      <ul className="flex flex-col">
        {occurrences.map((occurrence) => (
          <ExpenseRow key={occurrence.expense.id} occurrence={occurrence} />
        ))}
      </ul>
    </div>
  );
}

export function MonthExpensesCard({ summary, onAddExpense, isFirstUse }: MonthExpensesCardProps) {
  const occurrences = [...summary.fixed, ...summary.installments, ...summary.singles];
  const isEmpty = occurrences.length === 0;

  return (
    <Card id="gastos" className="@container flex flex-1 flex-col">
      <CardHeader
        icon={ReceiptText}
        title={isFirstUse ? "Comece por aqui" : "Gastos"}
        aside={isFirstUse ? undefined : `de ${monthName(summary.month)}`}
        subtitle={
          isFirstUse
            ? "Cadastre contas fixas, compras parceladas e gastos avulsos. Os gráficos aparecem em seguida."
            : isEmpty
              ? "Contas fixas, parceladas e avulsas"
              : "Marque o que foi pago. Toque no gasto para editar."
        }
      />

      <Group title="Fixos" dotClassName="bg-accent" total={summary.fixedTotal} occurrences={summary.fixed} />
      <Group
        title="Parcelados"
        dotClassName="bg-parcel"
        total={summary.installmentTotal}
        occurrences={summary.installments}
      />
      <Group
        title="Avulsos · só neste mês"
        dotClassName="bg-single"
        total={summary.singleTotal}
        occurrences={summary.singles}
      />

      {isEmpty ? (
        <div className="flex flex-col items-center gap-3.5 rounded-[20px] border border-dashed border-ink/20 px-4 py-6 text-center">
          <p className="text-[13px] text-muted">
            {isFirstUse
              ? "Ex.: internet todo mês, ou a geladeira na parcela 3 de 10."
              : "Nada para pagar neste mês."}
          </p>
          {isFirstUse && (
            <Button onClick={onAddExpense}>
              <Plus className="h-[18px] w-[18px]" /> Adicionar o primeiro gasto
            </Button>
          )}
        </div>
      ) : (
        // `mt-auto`: quando o card estica, a trilha fica no rodapé.
        <div className="mt-auto pt-5">
          <div className="border-t border-line pt-4">
            <PaymentTrail
              occurrences={occurrences}
              paidTotal={summary.paidTotal}
              remainingTotal={summary.remainingTotal}
            />
          </div>
        </div>
      )}
    </Card>
  );
}
