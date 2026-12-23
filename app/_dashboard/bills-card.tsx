"use client";

import { Plus, ReceiptText } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CardTitle } from "@/components/ui/card-title";
import { dayMonthLabel, getDueDate, monthName } from "@/lib/month";
import { cn, formatCurrencyBRL, round2 } from "@/lib/utils";
import { sortByAmount } from "@/services/expense.service";
import type { MonthSummary, Occurrence } from "@/types/expense";
import type { MonthBalance } from "@/types/income";
import type { SurplusPlan } from "@/types/overview";

import { BillRow } from "./bill-row";
import { SurplusColumn } from "./surplus-column";

interface BillsCardProps {
  summary: MonthSummary;
  /** O salário do mês (o já ganho ou o previsto) contra os gastos; a sobra da barra sai dele. */
  balance: MonthBalance;
  surplus: SurplusPlan | null;
  onAddExpense: () => void;
  /** Ainda não há nenhum gasto cadastrado, em mês nenhum. */
  isFirstUse: boolean;
  className?: string;
}

/** A partir desta fatia, o maior gasto merece ser dito. */
const BIG_BILL_SHARE = 0.3;
/** Um pedaço estreito demais não leva texto. */
const LABEL_SHARE = 0.14;
const SHORT_LABEL_SHARE = 0.07;

const percent = new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 1 });

/** A frase de baixo do título: quanto do salário vai embora e se um gasto pesa sozinho. */
function describeWeight(summary: MonthSummary, income: number | null, occurrences: Occurrence[]): string {
  const parts: string[] = [];
  if (income !== null && income > 0) {
    const perHundred = Math.round((summary.total / income) * 100);
    parts.push(
      perHundred <= 100
        ? `De cada R$ 100 do salário, R$ ${perHundred} pagam contas.`
        : `As contas passam o salário: R$ ${perHundred} para cada R$ 100.`
    );
  }
  const [biggest] = sortByAmount(occurrences, "desc");
  if (biggest && occurrences.length > 1 && biggest.amount / summary.total >= BIG_BILL_SHARE) {
    parts.push(`Só ${biggest.expense.name} é ${percent.format(biggest.amount / summary.total)} do que você paga.`);
  }
  return parts.join(" ");
}

interface Segment {
  label: string;
  value: number;
  className: string;
}

/** A barra do salário: fixos, parcelas, avulsos e o que sobra, cada um na sua largura. */
function SalaryBar({ segments }: { segments: Segment[] }) {
  const shown = segments.filter((segment) => segment.value > 0);
  const total = shown.reduce((sum, segment) => sum + segment.value, 0);
  const description = shown.map((segment) => `${segment.label} ${percent.format(segment.value / total)}`).join(", ");

  return (
    <div role="img" aria-label={description} className="flex h-[60px] gap-1">
      {shown.map((segment) => {
        const share = segment.value / total;
        return (
          <span
            key={segment.label}
            className={cn(
              "motion-size flex min-w-1.5 basis-0 items-center overflow-hidden rounded-[5px] text-[13px] font-bold whitespace-nowrap first:rounded-l-[16px] last:rounded-r-[16px] sm:text-[15px]",
              share >= SHORT_LABEL_SHARE && "px-2.5 max-sm:justify-center max-sm:px-0.5 sm:px-4",
              segment.className
            )}
            style={{ flexGrow: segment.value }}
          >
            {share >= SHORT_LABEL_SHARE && (
              <span>
                {share >= LABEL_SHARE && <span className="max-sm:hidden">{segment.label}, </span>}
                {percent.format(share)}
              </span>
            )}
          </span>
        );
      })}
    </div>
  );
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
    <div>
      <div className="flex items-baseline justify-between gap-2.5 pb-2.5">
        <h3 className="flex items-center gap-2.5 text-[15px] font-bold tracking-[-0.01em] text-ink">
          <span aria-hidden className={cn("h-2.5 w-2.5 flex-none rounded-[3px]", dotClassName)} />
          {title}
        </h3>
        {/* O recuo alinha o subtotal com os valores, que têm os botões à direita. */}
        <span className="money text-[14px] font-semibold text-muted [@media(hover:hover)]:@[88rem]:mr-16.5">
          {formatCurrencyBRL(total)}
        </span>
      </div>
      {/* As linhas seguem a largura da coluna: é nela que cabem (ou não) os botões de editar e remover. */}
      <ul className="@container">
        {sortByAmount(occurrences, "desc").map((occurrence) => (
          <BillRow key={occurrence.expense.id} occurrence={occurrence} />
        ))}
      </ul>
    </div>
  );
}

/**
 * "Para onde vai o salário": a barra com o peso de cada tipo de gasto e, embaixo, as contas do mês para marcar como
 * pagas, ao lado do que fazer com a sobra.
 */
export function BillsCard({ summary, balance, surplus, onAddExpense, isFirstUse, className }: BillsCardProps) {
  const occurrences = [...summary.fixed, ...summary.installments, ...summary.singles];
  const isEmpty = occurrences.length === 0;
  const paid = occurrences.filter((occurrence) => occurrence.paid).length;
  const { income } = balance;
  const leftover = income === null ? 0 : round2(Math.max(0, income - summary.total));

  return (
    <Card id="gastos" className={cn("@container flex flex-col gap-6", className)}>
      <CardTitle
        icon={ReceiptText}
        title={isFirstUse ? "Comece por aqui" : isEmpty ? `Sem contas em ${monthName(summary.month)}` : "Para onde vai o salário"}
        subtitle={
          isFirstUse
            ? "Cadastre contas fixas, compras parceladas e gastos avulsos. Os gráficos aparecem em seguida."
            : isEmpty
              ? "Nada para pagar neste mês."
              : describeWeight(summary, income, occurrences)
        }
        aside={
          !isEmpty && (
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
          <SalaryBar
            segments={[
              { label: "Fixos", value: summary.fixedTotal, className: "bg-accent text-on-ink" },
              { label: "Parcelas", value: summary.installmentTotal, className: "bg-parcel text-on-asset" },
              { label: "Avulsos", value: summary.singleTotal, className: "bg-single text-on-ink" },
              { label: "Sobra", value: leftover, className: "bg-lime text-on-lime" },
            ]}
          />

          {/* `key` fecha edições abertas ao trocar de mês: elas se referem ao mês anterior. */}
          <div key={summary.month} className="grid gap-x-10 gap-y-7 @2xl:grid-cols-2 @5xl:grid-cols-3">
            <Group title="Fixos" dotClassName="bg-accent" total={summary.fixedTotal} occurrences={summary.fixed} />
            {(summary.installments.length > 0 || summary.singles.length > 0) && (
              <div className="flex min-w-0 flex-col gap-7">
                <Group
                  title="Parcelas"
                  dotClassName="bg-parcel"
                  total={summary.installmentTotal}
                  occurrences={summary.installments}
                />
                <Group
                  title="Avulsos, só neste mês"
                  dotClassName="bg-single"
                  total={summary.singleTotal}
                  occurrences={summary.singles}
                />
              </div>
            )}
            {surplus && <SurplusColumn plan={surplus} />}
          </div>

          {surplus && surplus.surplus > 0 && (
            <p className="text-[13px] text-faint">
              A divisão da sobra é uma sugestão de regras práticas, não recomendação de investimento. Mercado, transporte
              e o que mais não estiver lançado aqui saem antes dela. Dívida no rotativo ou no cheque especial vem antes;
              parcela sem juros não precisa ser adiantada.
            </p>
          )}
        </>
      )}
    </Card>
  );
}
