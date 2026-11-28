import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { monthName } from "@/lib/month";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import type { MonthSummary, Occurrence } from "@/types/expense";

import { ExpenseForm } from "./expense-form";
import { ExpenseRow } from "./expense-row";

interface MonthExpensesCardProps {
  summary: MonthSummary;
  isAdding: boolean;
  onAddingChange: (isAdding: boolean) => void;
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
    <div className="mt-3 first:mt-0">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="flex items-center gap-1.5 text-[12px] font-semibold text-muted">
          <span className={cn("h-2 w-2 rounded-[2px]", dotClassName)} />
          {title}
        </h3>
        {/* O recuo alinha o subtotal com os valores, que têm os botões à direita. */}
        <span className="money text-[12px] font-semibold text-muted [@media(hover:hover)]:mr-16.5">{formatCurrencyBRL(total)}</span>
      </div>
      <ul className="flex flex-col">
        {occurrences.map((occurrence) => (
          <ExpenseRow key={occurrence.expense.id} occurrence={occurrence} />
        ))}
      </ul>
    </div>
  );
}

export function MonthExpensesCard({ summary, isAdding, onAddingChange, isFirstUse }: MonthExpensesCardProps) {
  const isEmpty = summary.fixed.length + summary.installments.length + summary.singles.length === 0;

  return (
    <Card id="gastos" className="@container flex-1">
      <CardHeader
        title={isFirstUse ? "comece por aqui" : `gastos de ${monthName(summary.month)}`}
        subtitle={
          isFirstUse
            ? "Cadastre contas fixas, compras parceladas e gastos avulsos. Os gráficos aparecem em seguida."
            : isEmpty
              ? "Contas fixas, parceladas e avulsas"
              : "Marque o que foi pago. Toque no gasto para editar."
        }
      >
        {/* No celular há a barra inferior; no desktop, o botão do card do mês. */}
        {!isAdding && !isFirstUse && (
          <Button size="sm" variant="outline" className="hidden sm:inline-flex lg:hidden" onClick={() => onAddingChange(true)}>
            <Plus className="h-4 w-4" /> Novo gasto
          </Button>
        )}
      </CardHeader>

      {isAdding && <ExpenseForm month={summary.month} onClose={() => onAddingChange(false)} />}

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

      {isEmpty && !isAdding && (
        <div className="flex flex-col items-center gap-3 rounded-md border border-dashed border-ink/15 px-4 py-5 text-center">
          <p className="text-[12.5px] text-muted">
            {isFirstUse
              ? "Ex.: internet todo mês, ou a geladeira na parcela 3 de 10."
              : "Nenhum gasto neste mês."}
          </p>
          {isFirstUse && (
            <Button onClick={() => onAddingChange(true)}>
              <Plus className="h-4 w-4" /> Adicionar o primeiro gasto
            </Button>
          )}
        </div>
      )}
    </Card>
  );
}
