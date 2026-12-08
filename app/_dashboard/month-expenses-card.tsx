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
  className?: string;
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

export function MonthExpensesCard({ summary, onAddExpense, isFirstUse, className }: MonthExpensesCardProps) {
  const occurrences = [...summary.fixed, ...summary.installments, ...summary.singles];
  const isEmpty = occurrences.length === 0;

  return (
    // A partir de 1024px a lista não conta para a altura da linha (`contain: size`): o card fica do tamanho dos
    // vizinhos. O mínimo é para ele não sumir se ficar sozinho na linha.
    // Abaixo disso não há limite: rolar dentro da rolagem da página atrapalha no toque.
    <Card id="gastos" className={cn("@container flex flex-col lg:min-h-[32rem] lg:[contain:size]", className)}>
      <CardHeader
        variant="panel"
        icon={ReceiptText}
        title={isFirstUse ? "Comece por aqui" : `Contas de ${monthName(summary.month)}`}
        aside={isFirstUse || isEmpty ? undefined : "Marque o que foi pago · toque para editar"}
        subtitle={
          isFirstUse
            ? "Cadastre contas fixas, compras parceladas e gastos avulsos. Os gráficos aparecem em seguida."
            : isEmpty
              ? "Contas fixas, parceladas e avulsas"
              : undefined
        }
      />

      {/* O andamento do mês vem antes da lista: é a primeira coisa que se confere. */}
      {!isEmpty && (
        <div className="mb-3 rounded-[14px] bg-sunken px-4 py-3.5">
          <PaymentTrail
            occurrences={occurrences}
            paidTotal={summary.paidTotal}
            remainingTotal={summary.remainingTotal}
          />
        </div>
      )}

      {/* Quando a lista não cabe, só ela rola: o título e o andamento do mês ficam à vista. */}
      <div className="scroll-pill lg:-mr-3 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:pr-3">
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

        {isEmpty && (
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
        )}
      </div>
    </Card>
  );
}
