"use client";

import { Plus, ReceiptText } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CardTitle } from "@/components/ui/card-title";
import { dayMonthLabel, getDueDate, monthName } from "@/lib/month";
import { cn, formatCurrencyBRL, round2 } from "@/lib/utils";
import { sortByAmount } from "@/services/expense.service";
import type { MonthSummary } from "@/types/expense";
import type { MonthBalance } from "@/types/income";
import type { MonthlyInvestment, SurplusPlan } from "@/types/overview";

import { BillGroup } from "./bill-group";
import { MarkAllPaid } from "./mark-all-paid";
import { SalaryBar } from "./salary-bar";
import { SurplusColumn, describeStage, getSinglesTitle } from "./surplus-column";

interface BillsCardProps {
  summary: MonthSummary;
  /** De onde vem o valor da parte da casa no mês; `null` sem uma casa ligada. */
  houseNote: string | null;
  /** A parte da casa pode ser marcada como paga daqui. */
  canPayHouse: boolean;
  /** Tudo o que falta pagar em parcelas, do mês escolhido até a última, sem as já marcadas como pagas. */
  installmentsLeft: number;
  /** O salário do mês (o já ganho ou o previsto) contra os gastos; a sobra da barra sai dele. */
  balance: MonthBalance;
  surplus: SurplusPlan | null;
  /** No que investir a fatia da sobra; `null` sem valor ou sem pesquisa. */
  investment: MonthlyInvestment | null;
  onAddExpense: () => void;
  /** Ainda não há nenhum gasto cadastrado, em mês nenhum. */
  isFirstUse: boolean;
  className?: string;
}

/** A partir desta fatia, a maior conta merece ser dita. */
const BIG_BILL_SHARE = 0.3;

const percent = new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 1 });

/** A frase de baixo do título: quanto do salário vai para as contas (sem os avulsos) e se uma pesa sozinha. */
function describeWeight(summary: MonthSummary, income: number | null): string {
  const bills = [...summary.fixed, ...summary.installments];
  const billsTotal = round2(summary.fixedTotal + summary.installmentTotal);
  if (billsTotal === 0) return "Só avulsos neste mês.";

  const parts: string[] = [];
  if (income !== null && income > 0) {
    const perHundred = Math.round((billsTotal / income) * 100);
    parts.push(
      perHundred <= 100
        ? `De cada R$ 100 do salário, R$ ${perHundred} pagam contas.`
        : `As contas passam o salário: R$ ${perHundred} para cada R$ 100.`
    );
  }
  const [biggest] = sortByAmount(bills, "desc");
  if (biggest && bills.length > 1 && biggest.amount / billsTotal >= BIG_BILL_SHARE) {
    parts.push(`Só ${biggest.expense.name} é ${percent.format(biggest.amount / billsTotal)} do total.`);
  }
  return parts.join(" ");
}

/**
 * "Para onde vai o salário", em três colunas: fixos; parcelas e avulsos; e a sobra, com a sugestão de divisão. As
 * contas se marcam como pagas aqui.
 */
export function BillsCard(props: BillsCardProps) {
  const { summary, houseNote, canPayHouse, installmentsLeft, balance, surplus, investment } = props;
  const { onAddExpense, isFirstUse, className } = props;
  const occurrences = [...summary.fixed, ...summary.installments, ...summary.singles];
  const isEmpty = occurrences.length === 0;
  const paid = occurrences.filter((occurrence) => occurrence.paid).length;
  // Os avulsos ficam embaixo das parcelas: a coluna da sobra já é a mais comprida.
  const hasMiddleColumn = summary.installments.length > 0 || summary.singles.length > 0 || installmentsLeft > 0;
  const installmentsFooter =
    installmentsLeft > 0
      ? { label: `Falta pagar ao todo, de ${monthName(summary.month)} em diante`, value: installmentsLeft }
      : null;
  const columns = [summary.fixed.length > 0, hasMiddleColumn, surplus !== null].filter(Boolean).length;

  return (
    <Card id="gastos" className={cn("@container flex flex-col gap-5", className)}>
      <CardTitle
        icon={ReceiptText}
        title={isFirstUse ? "Comece por aqui" : isEmpty ? `Sem contas em ${monthName(summary.month)}` : "Para onde vai o salário"}
        subtitle={
          isFirstUse
            ? "Cadastre contas fixas, compras parceladas e gastos avulsos. Os gráficos aparecem em seguida."
            : isEmpty
              ? "Nada para pagar neste mês."
              : describeWeight(summary, balance.income)
        }
        aside={
          !isEmpty && (
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
              <div className="flex flex-col sm:items-end sm:text-right">
                <span className="text-[15px] font-bold text-ink">
                  {paid} de {occurrences.length} contas pagas
                </span>
                <span className="text-[14px] text-muted">
                  {summary.remainingTotal > 0
                    ? `Faltam ${formatCurrencyBRL(summary.remainingTotal)} até ${dayMonthLabel(getDueDate(summary.month))}`
                    : "Tudo pago"}
                </span>
              </div>
              <MarkAllPaid month={summary.month} occurrences={occurrences} canPayHouse={canPayHouse} />
            </div>
          )
        }
      />

      {isFirstUse && (
        <Button onClick={onAddExpense} className="self-start">
          <Plus className="h-[18px] w-[18px]" /> Adicionar o primeiro gasto
        </Button>
      )}

      {!isEmpty && (
        <>
          <SalaryBar summary={summary} income={balance.income} isClosed={surplus?.isClosed ?? false} />

          {/* `key` fecha edições abertas ao trocar de mês: elas se referem ao mês anterior. */}
          <div
            key={summary.month}
            className={cn(
              "grid items-start gap-x-10 gap-y-6",
              columns === 2 && "@2xl:grid-cols-2",
              // Em meia largura a sobra desce e ocupa a linha inteira.
              columns === 3 && "@2xl:grid-cols-2 @2xl:*:last:col-span-2 @4xl:grid-cols-3 @4xl:*:last:col-span-1"
            )}
          >
            <BillGroup
              title="Fixos"
              dotClassName="bg-accent"
              total={summary.fixedTotal}
              occurrences={summary.fixed}
              houseNote={houseNote}
              canPayHouse={canPayHouse}
            />
            {hasMiddleColumn && (
              <div className="flex min-w-0 flex-col gap-5">
                <BillGroup
                  title="Parcelas"
                  dotClassName="bg-parcel"
                  total={summary.installmentTotal}
                  occurrences={summary.installments}
                  footer={installmentsFooter}
                />
                <BillGroup
                  title={getSinglesTitle(surplus)}
                  dotClassName="bg-single"
                  total={summary.singleTotal}
                  occurrences={summary.singles}
                />
              </div>
            )}
            {surplus && (
              <SurplusColumn
                plan={surplus}
                investment={investment}
                bills={round2(summary.fixedTotal + summary.installmentTotal)}
              />
            )}
          </div>

          {surplus && surplus.shares.length > 0 && (
            <p className="border-t border-line pt-3 text-[13px] text-muted">
              {describeStage(surplus)} É uma sugestão de regras práticas, não recomendação de investimento: mercado,
              transporte e dívida no rotativo vêm antes.
            </p>
          )}
        </>
      )}
    </Card>
  );
}
