"use client";

import { useState } from "react";
import { Loader2, RotateCw, TriangleAlert } from "lucide-react";

import { Sheet } from "@/components/ui/sheet";
import { dayMonthLabel, monthLabel, monthName } from "@/lib/month";
import { capitalize, formatCurrencyBRL } from "@/lib/utils";
import type { Asset, DividendPayment, DividendSummary } from "@/types/asset";
import type { DividendEvent, DividendsResult } from "@/types/market";

import { describeDividendProblems, formatQuantity, formatRate } from "./asset-format";
import { DividendForm } from "./lazy-forms";

export interface DividendsStatus {
  result: DividendsResult | null;
  isLoading: boolean;
  /** A rota do app não respondeu. */
  failed: boolean;
  onReload: () => void;
}

/** Estável: sem resposta da B3 o formulário não deve ver uma lista nova a cada desenho. */
const NO_EVENTS: DividendEvent[] = [];

const LABELS: Record<string, string> = { DIVIDENDO: "Dividendo", JCP: "JCP", RENDIMENTO: "Rendimento" };

/** "em 14/12" quando já caiu; "cai 20/12" quando ainda não. O anotado sem data não repete o "anotado" da linha. */
function describeDate({ paymentDate, upcoming }: DividendPayment): string {
  if (!paymentDate) return upcoming ? "a receber" : "";
  return upcoming ? `cai ${dayMonthLabel(paymentDate)}` : `em ${dayMonthLabel(paymentDate)}`;
}

/** A data-com quando é a mesma em todos os pagamentos que a têm; `null` se há mais de uma ou nenhuma. */
export function sharedRecordDate(payments: DividendPayment[]): string | null {
  const dates = new Set(payments.flatMap(({ detail }) => (detail ? [detail.recordDate] : [])));
  const [only] = dates;
  return dates.size === 1 && only ? only : null;
}

/** `showRecordDate`: com datas-com diferentes, cada linha diz a sua. */
function PaymentRow({ payment, showRecordDate }: { payment: DividendPayment; showRecordDate: boolean }) {
  const { ticker, label, amount, detail } = payment;
  const how = detail
    ? `${formatQuantity(detail.quantity)} × ${formatRate(detail.rate)}${showRecordDate ? ` · data-com ${dayMonthLabel(detail.recordDate)}` : ""}`
    : label
      ? (LABELS[label] ?? capitalize(label.toLowerCase()))
      : "anotado";
  return (
    <li className="flex min-h-12 items-center justify-between gap-3 border-t border-deep-line py-1.5">
      <span className="min-w-0 text-[15px] font-semibold">
        {ticker} <span className="money text-[13px] font-normal text-on-deep-muted">{how}</span>
      </span>
      <span className="money flex-none text-right text-[15px] font-bold whitespace-nowrap">
        {formatCurrencyBRL(amount)} <span className="text-[13px] font-normal text-on-deep-muted">{describeDate(payment)}</span>
      </span>
    </li>
  );
}

function Notice({ status }: { status: DividendsStatus }) {
  const { result, isLoading, failed, onReload } = status;
  if (isLoading) {
    return (
      <p role="status" className="flex items-center gap-2 text-[12.5px] text-on-deep-muted">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Buscando proventos na B3…
      </p>
    );
  }
  const problems = result?.problems ?? [];
  const messages = failed
    ? ["Não foi possível buscar os proventos. Confira a internet."]
    : describeDividendProblems(problems);
  if (messages.length === 0) return null;
  // Falta de acesso no plano não se resolve tentando de novo.
  const canRetry = failed || problems.some((problem) => problem.reason !== "forbidden");

  return (
    <div role="status" className="rounded-2xl bg-deep-empty px-4 py-3">
      {messages.map((message) => (
        <p key={message} className="mt-1 flex items-start gap-2 text-[12.5px] text-on-deep first:mt-0">
          <TriangleAlert className="mt-0.5 h-3.5 w-3.5 flex-none text-on-deep-warn" aria-hidden /> {message}
        </p>
      ))}
      <p className="mt-1.5 text-[12.5px] text-on-deep-muted">O que faltar, dá para anotar à mão.</p>
      {canRetry && (
        <button
          type="button"
          onClick={onReload}
          className="mt-2.5 flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-deep-line px-4 text-[13px] font-semibold"
        >
          <RotateCw className="h-3.5 w-3.5" aria-hidden /> Tentar de novo
        </button>
      )}
    </div>
  );
}

/** "Proventos de dezembro, todos pagos", ou quanto ainda vai cair. */
function describeHeading({ month, payments, upcoming }: DividendSummary): string {
  const name = monthName(month);
  if (payments.length === 0) return `Proventos de ${name}`;
  if (upcoming > 0) return `Proventos de ${name}, ${formatCurrencyBRL(upcoming)} a receber`;
  return `Proventos de ${name}, todos pagos`;
}

interface DividendListProps {
  summary: DividendSummary;
  assets: Asset[];
  status: DividendsStatus;
}

/** Os dividendos, JCP e rendimentos do mês escolhido, dentro do card escuro, com o "Anotar". */
export function DividendList({ summary, assets, status }: DividendListProps) {
  const [isAdding, setIsAdding] = useState(false);
  const { month, payments } = summary;
  const recordDate = sharedRecordDate(payments);

  return (
    <div id="proventos" className="flex flex-col gap-3">
      <Notice status={status} />
      <div>
        <div className="flex min-h-12 items-center justify-between gap-3">
          <h3 className="money min-w-0 text-[15px] leading-snug font-bold">{describeHeading(summary)}</h3>
          <button
            type="button"
            onClick={() => setIsAdding(true)}
            className="min-h-11 flex-none cursor-pointer rounded-full bg-deep-line px-4 text-[14px] font-semibold transition-opacity hover:opacity-90"
          >
            Anotar
          </button>
        </div>
        {payments.length > 0 ? (
          <ul className="[scrollbar-width:none] lg:max-h-72 lg:overflow-y-auto [&::-webkit-scrollbar]:hidden">
            {payments.map((payment, index) => (
              <PaymentRow
                key={`${payment.assetId}-${payment.paymentDate}-${payment.label}-${index}`}
                payment={payment}
                showRecordDate={recordDate === null}
              />
            ))}
          </ul>
        ) : (
          <p className="border-t border-deep-line py-3 text-[14px] text-on-deep-muted">Nenhum provento neste mês.</p>
        )}
      </div>

      {isAdding && (
        <Sheet
          variant="modal"
          title="Anotar provento"
          subtitle={`${capitalize(monthLabel(month))} · para o que a B3 não informa ou informa diferente`}
          onClose={() => setIsAdding(false)}
        >
          <DividendForm
            key={month}
            month={month}
            assets={assets}
            payments={payments}
            events={status.result?.events ?? NO_EVENTS}
            onClose={() => setIsAdding(false)}
          />
        </Sheet>
      )}
    </div>
  );
}
