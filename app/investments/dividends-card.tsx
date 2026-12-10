"use client";

import { useMemo, useState } from "react";
import { Coins, Loader2, Plus, RotateCw, TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Sheet } from "@/components/ui/sheet";
import { dayMonthLabel, monthLabel, monthName, monthShortLabel } from "@/lib/month";
import { capitalize, cn, formatCurrencyBRL, round2 } from "@/lib/utils";
import type { Asset, DividendPayment, DividendSummary } from "@/types/asset";
import type { DividendEvent, DividendsResult } from "@/types/market";
import type { PassiveCoverage as PassiveCoverageData } from "@/types/overview";

import { describeDividendProblems, formatQuantity, formatRate } from "./asset-format";
import { FoldButton, FoldPanel } from "./fold";
import { DividendForm } from "./lazy-forms";
import { MiniBars, type MiniBarColumn } from "./mini-bars";
import { PanelHeader } from "./panel-header";
import { PassiveCoverage } from "./passive-coverage";

interface DividendsStatus {
  result: DividendsResult | null;
  isLoading: boolean;
  /** A rota do app não respondeu. */
  failed: boolean;
  onReload: () => void;
}

/** Estável: sem resposta da brapi o formulário não deve ver uma lista nova a cada desenho. */
const NO_EVENTS: DividendEvent[] = [];

const LABELS: Record<string, string> = { DIVIDENDO: "Dividendo", JCP: "JCP", RENDIMENTO: "Rendimento" };

function sentenceCase(text: string): string {
  return text.charAt(0) + text.slice(1).toLowerCase();
}

/** O que a etiqueta do pagamento diz: a data quando há, senão só se já caiu ou ainda não. */
function describeStatus({ paymentDate, upcoming }: DividendPayment): string {
  if (!paymentDate) return upcoming ? "A receber" : "Anotado";
  return `${upcoming ? "Cai" : "Pago"} ${dayMonthLabel(paymentDate)}`;
}

/** A data-com quando é a mesma em todos os pagamentos que a têm; `null` se há mais de uma ou nenhuma. */
function sharedRecordDate(payments: DividendPayment[]): string | null {
  const dates = new Set(payments.flatMap(({ detail }) => (detail ? [detail.recordDate] : [])));
  const [only] = dates;
  return dates.size === 1 && only ? only : null;
}

/** O que vale para a lista toda: a data-com (quando é uma só) e que os valores são brutos. */
function describePayments(payments: DividendPayment[], recordDate: string | null): string {
  const hasJcp = payments.some((payment) => payment.label === "JCP");
  const shared = recordDate
    ? `Data-com ${dayMonthLabel(recordDate)}${payments.filter((payment) => payment.detail).length > 1 ? " para todos" : ""}. `
    : "";
  return `${shared}Valores brutos${hasJcp ? " (o JCP tem imposto retido na fonte)" : ""}, pela quantidade que você tinha na data-com.`;
}

/** `showRecordDate`: com datas-com diferentes, cada linha diz a sua. */
function PaymentRow({ payment, showRecordDate }: { payment: DividendPayment; showRecordDate: boolean }) {
  const { ticker, label, amount, detail, upcoming } = payment;
  return (
    // Compacto: duas linhas baixas. Em cima o ativo, a etiqueta e o valor; embaixo o cálculo.
    <li className="border-t border-line py-2">
      <span className="flex items-center gap-2">
        <span className="min-w-0 truncate text-[14px] font-semibold text-ink">{ticker}</span>
        <span
          className={cn(
            "flex-none rounded-full px-1.5 py-px text-[11px] font-semibold",
            upcoming ? "bg-sunken text-muted" : "bg-lime-soft text-good"
          )}
        >
          {describeStatus(payment)}
        </span>
        <span className="money ml-auto flex-none text-[14px] font-semibold text-ink">{formatCurrencyBRL(amount)}</span>
      </span>
      <span className="money block text-[12px] leading-snug text-muted">
        {label ? (LABELS[label] ?? sentenceCase(label)) : "Anotado"}
        {detail && ` · ${formatQuantity(detail.quantity)} × ${formatRate(detail.rate)}`}
        {detail && showRecordDate && ` · data-com ${dayMonthLabel(detail.recordDate)}`}
      </span>
    </li>
  );
}

function Notice({ status }: { status: DividendsStatus }) {
  const { result, isLoading, failed, onReload } = status;
  if (isLoading) {
    return (
      <p role="status" className="flex items-center gap-2 text-[13px] text-muted">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Buscando proventos na brapi…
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
    <div role="status" className="rounded-2xl bg-sunken px-4 py-3">
      {messages.map((message) => (
        <p key={message} className="mt-1 flex items-start gap-2 text-[13px] text-bad first:mt-0">
          <TriangleAlert className="mt-0.5 h-3.5 w-3.5 flex-none" aria-hidden /> {message}
        </p>
      ))}
      <p className="mt-1.5 text-[13px] text-muted">O que faltar, dá para anotar à mão.</p>
      {canRetry && (
        <Button variant="outline" size="sm" onClick={onReload} className="mt-2.5">
          <RotateCw className="h-3.5 w-3.5" /> Tentar de novo
        </Button>
      )}
    </div>
  );
}

/** O total do mês e, numa barra só, quanto já caiu e quanto ainda vai cair. */
function MonthTotal({ month, received, upcoming }: { month: DividendSummary["month"]; received: number; upcoming: number }) {
  const total = round2(received + upcoming);

  return (
    <div className="flex flex-col gap-2.5">
      <p className="text-[14px] text-muted">{capitalize(monthName(month))}</p>
      <p className="display text-[clamp(34px,3.4vw,40px)] leading-none tracking-[-0.035em] text-ink">
        <span className="money">{formatCurrencyBRL(total)}</span>
      </p>
      {total > 0 && (
        <div
          role="img"
          aria-label={`${formatCurrencyBRL(received)} recebido de ${formatCurrencyBRL(total)}`}
          className="mt-1 flex h-2.5 gap-[3px]"
        >
          {received > 0 && (
            <span className="rounded-l-full rounded-r-[3px] bg-surplus motion-size" style={{ flexGrow: received }} />
          )}
          {upcoming > 0 && (
            <span className="rounded-l-[3px] rounded-r-full bg-planned motion-size" style={{ flexGrow: upcoming }} />
          )}
        </div>
      )}
      <p className="flex flex-wrap gap-x-[18px] gap-y-1.5 text-[13px] text-muted">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[3px] bg-surplus" aria-hidden />
          <span className="money">{formatCurrencyBRL(received)} recebido</span>
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[3px] bg-planned" aria-hidden />
          <span className="money">{formatCurrencyBRL(upcoming)} a receber</span>
        </span>
      </p>
    </div>
  );
}

interface DividendsCardProps {
  summary: DividendSummary;
  /** Quanto dos gastos fixos do mês os proventos cobrem. */
  coverage: PassiveCoverageData;
  assets: Asset[];
  status: DividendsStatus;
  className?: string;
}

/** Dividendos, JCP e rendimentos do mês escolhido no topo e dos 11 anteriores. */
export function DividendsCard({ summary, coverage, assets, status, className }: DividendsCardProps) {
  const [isAdding, setIsAdding] = useState(false);
  // Só da tela, não é guardado: a lista de pagamentos volta aberta ao recarregar.
  const [isListCollapsed, setIsListCollapsed] = useState(false);
  const { month, payments, history, historyReceived, announced, received, upcoming } = summary;
  const hasHistory = history.some((item) => item.received + item.upcoming > 0);
  const since = status.result?.since;
  const recordDate = sharedRecordDate(payments);

  const columns = useMemo<MiniBarColumn[]>(
    () =>
      history.map((item) => ({
        key: item.month,
        label: monthName(item.month).slice(0, 3),
        description: `${monthShortLabel(item.month)}: recebido ${formatCurrencyBRL(item.received)}; a receber ${formatCurrencyBRL(item.upcoming)}`,
        segments: [
          { value: item.received, className: "bg-surplus" },
          { value: item.upcoming, className: "bg-planned" },
        ],
      })),
    [history]
  );

  return (
    // Com altura máxima a partir de 1024px: o título e o total do mês ficam; o resto rola.
    <Card id="proventos" className={cn("flex flex-col gap-5 sm:p-7 lg:max-h-[56rem]", className)}>
      <PanelHeader title="Proventos" icon={Coins}>
        <Button variant="outline" size="sm" onClick={() => setIsAdding(true)}>
          <Plus className="h-4 w-4" /> Anotar
        </Button>
      </PanelHeader>

      <MonthTotal month={month} received={received} upcoming={upcoming} />

      {/* Só a lista de pagamentos rola (a partir de 1024px); o aviso, o gráfico e a cobertura ficam fixos no card. */}
      <div className="flex flex-col gap-5 lg:min-h-0 lg:flex-1">
        <Notice status={status} />

        {payments.length > 0 && (
          <div className="flex flex-col lg:min-h-0 lg:flex-1">
            <h3 className="flex items-center gap-2 pb-1.5 text-[13px] font-semibold text-muted">
              <span>Pagamentos do mês</span>
              <FoldButton
                isCollapsed={isListCollapsed}
                subject="pagamentos do mês"
                count={payments.length}
                unit={["pagamento", "pagamentos"]}
                onToggle={() => setIsListCollapsed((current) => !current)}
              />
              <span className="money ml-auto font-medium">
                {payments.length} {payments.length === 1 ? "pagamento" : "pagamentos"}
              </span>
            </h3>
            <FoldPanel isCollapsed={isListCollapsed} className="lg:min-h-0 lg:flex-1" innerClassName="flex flex-col">
              <ul className="scroll-pill lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:pr-3">
                {payments.map((payment, index) => (
                  <PaymentRow
                    key={`${payment.assetId}-${payment.paymentDate}-${payment.label}-${index}`}
                    payment={payment}
                    showRecordDate={recordDate === null}
                  />
                ))}
              </ul>
              <p className="flex-none border-t border-line pt-2 text-[12px] text-muted">
                {describePayments(payments, recordDate)}
              </p>
            </FoldPanel>
          </div>
        )}

        {hasHistory ? (
          <>
            <MiniBars
              key={month}
              title="Últimos 12 meses"
              columns={columns}
              selectedIndex={columns.length - 1}
              readout={(index) => {
                const shown = index === null ? null : history[index];
                if (!shown) return `${formatCurrencyBRL(historyReceived)} recebidos`;
                return `${monthShortLabel(shown.month)}: ${formatCurrencyBRL(shown.received)}${
                  shown.upcoming > 0 ? ` + ${formatCurrencyBRL(shown.upcoming)} a receber` : ""
                }`;
              }}
            />
            {announced > 0 && (
              <p className="-mt-2 text-[13px] text-muted">
                <strong className="money font-semibold text-ink">{formatCurrencyBRL(announced)}</strong> anunciados ainda por
                receber.
              </p>
            )}
            <PassiveCoverage coverage={coverage} />
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center rounded-[20px] border border-dashed border-ink/20 px-4 py-8 text-center">
            <p className="max-w-sm text-[13px] text-muted">
              Nenhum provento nos 12 meses até {monthName(month)}.
              {announced > 0 && ` Há ${formatCurrencyBRL(announced)} anunciados para depois.`}
            </p>
          </div>
        )}

        {since && (
          <p className="text-[12px] text-faint">
            A brapi é consultada de {dayMonthLabel(since)}/{since.slice(0, 4)} em diante.
          </p>
        )}
      </div>

      {isAdding && (
        <Sheet
          variant="modal"
          title="Anotar provento"
          subtitle={`${monthLabel(month)} · para o que a brapi não informa ou informa diferente`}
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
    </Card>
  );
}
