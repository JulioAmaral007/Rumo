"use client";

import { useState } from "react";
import { Coins, Loader2, Plus, RotateCw, TriangleAlert } from "lucide-react";

import { BigMoney } from "@/components/ui/big-money";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Sheet } from "@/components/ui/sheet";
import { dayMonthLabel, monthName, monthShortLabel } from "@/lib/month";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import * as chartService from "@/services/chart.service";
import type { Asset, DividendMonth, DividendPayment, DividendSummary } from "@/types/asset";
import type { DividendsResult } from "@/types/market";
import type { PassiveCoverage as PassiveCoverageData } from "@/types/overview";

import { AxisTicks, GridLines, MonthAxis, monthColumns } from "../_dashboard/chart-parts";
import { useScrub } from "../_dashboard/use-scrub";
import { describeDividendProblems, formatQuantity, formatRate } from "./asset-format";
import { DividendForm } from "./lazy-forms";
import { PassiveCoverage } from "./passive-coverage";

export interface DividendsStatus {
  result: DividendsResult | null;
  isLoading: boolean;
  /** A rota do app não respondeu. */
  failed: boolean;
  onReload: () => void;
}

const LABELS: Record<string, string> = { DIVIDENDO: "Dividendo", JCP: "JCP", RENDIMENTO: "Rendimento" };

function sentenceCase(text: string): string {
  return text.charAt(0) + text.slice(1).toLowerCase();
}

/** Os 12 meses até o escolhido, uma coluna cada: o recebido e, por cima, o que ainda vai cair. */
function DividendChart({ history }: { history: DividendMonth[] }) {
  const count = history.length;
  const scrub = useScrub(count);
  // Em repouso, o painel mostra o mês escolhido no topo: o último.
  const shownIndex = scrub.index ?? count - 1;
  const shown = history[shownIndex];
  const scale = chartService.getAxisScale(Math.max(...history.map((item) => item.received + item.upcoming)), 3);
  const toPercent = (value: number) => (value / scale.max) * 100;
  const hasUpcoming = history.some((item) => item.upcoming > 0);

  return (
    <div className="[--chart-gutter:2.75rem]">
      <div className="rounded-[20px] bg-sunken px-[18px] py-4">
        <p className="text-[13px] text-muted">Recebido em {monthShortLabel(shown.month)}</p>
        <p className="display mt-0.5 text-[clamp(32px,3.4vw,40px)] leading-tight text-ink">
          <BigMoney value={shown.received} instant />
        </p>
        <p className="mt-0.5 text-[13px] text-muted">
          {shown.upcoming > 0 ? `Mais ${formatCurrencyBRL(shown.upcoming)} a receber no mês` : "Nada mais a receber no mês"}
        </p>
      </div>

      <div className="relative mt-6 flex h-40">
        <AxisTicks ticks={scale.ticks} toPercent={toPercent} />
        <div className="relative min-w-0 flex-1">
          <GridLines ticks={scale.ticks} toPercent={toPercent} />
          <div className="absolute inset-0 grid touch-pan-y select-none" style={monthColumns(count)} {...scrub.handlers}>
            {history.map((item, index) => (
              <button
                key={item.month}
                type="button"
                onFocus={(event) => event.target.matches(":focus-visible") && scrub.setIndex(index)}
                aria-label={`${monthShortLabel(item.month)}: recebido ${formatCurrencyBRL(item.received)}; a receber ${formatCurrencyBRL(item.upcoming)}`}
                className={cn("relative h-full min-w-0", scrub.index === index && "bg-ink/[0.06]")}
              >
                <span
                  aria-hidden
                  className="absolute bottom-0 left-1/2 flex w-[76%] max-w-9 -translate-x-1/2 flex-col justify-end gap-0.5 overflow-hidden rounded-t-[7px] rounded-b-[2px] motion-size"
                  style={{ height: `${toPercent(item.received + item.upcoming)}%` }}
                >
                  {item.upcoming > 0 && <span className="min-h-0 basis-0 bg-planned motion-size" style={{ flexGrow: item.upcoming }} />}
                  {item.received > 0 && (
                    <span
                      className={cn("min-h-0 basis-0 motion-size", index === shownIndex ? "bg-surplus" : "bg-lime")}
                      style={{ flexGrow: item.received }}
                    />
                  )}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <MonthAxis months={history.map((item) => item.month)} selectedMonth={history[count - 1].month} />

      {hasUpcoming && (
        <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-muted">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[3px] bg-lime" aria-hidden /> Recebido
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[3px] bg-planned" aria-hidden /> A receber
          </span>
        </p>
      )}
    </div>
  );
}

function PaymentRow({ payment }: { payment: DividendPayment }) {
  const { ticker, label, amount, detail, paymentDate, upcoming } = payment;
  return (
    <li className="flex items-center gap-3 border-t border-line py-2.5">
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[14px] font-medium text-ink">
          {ticker}
          <span className="ml-1.5 text-[12px] font-normal text-muted">
            {label ? (LABELS[label] ?? sentenceCase(label)) : "anotado"}
          </span>
        </span>
        {detail && (
          <span className="money block text-[12px] text-muted">
            {formatQuantity(detail.quantity)} × {formatRate(detail.rate)} · data-com {dayMonthLabel(detail.recordDate)}
          </span>
        )}
      </span>
      <span className="flex-none text-right">
        <span className="money block text-[14px] font-semibold text-ink">{formatCurrencyBRL(amount)}</span>
        {paymentDate && (
          <span className="block text-[12px] text-muted">
            {upcoming ? "cai" : "caiu"} em {dayMonthLabel(paymentDate)}
          </span>
        )}
      </span>
    </li>
  );
}

function Notice({ status }: { status: DividendsStatus }) {
  const { result, isLoading, failed, onReload } = status;
  if (isLoading) {
    return (
      <p role="status" className="mb-3 flex items-center gap-2 text-[13px] text-muted">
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
    <div role="status" className="mb-3 rounded-2xl bg-sunken px-4 py-3">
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
  const { month, payments, history, historyReceived, announced } = summary;
  const hasHistory = history.some((item) => item.received + item.upcoming > 0);
  const since = status.result?.since;

  return (
    <Card id="proventos" className={cn("flex flex-col", className)}>
      <CardHeader icon={Coins} title="Proventos" aside={`em ${monthName(month)}`}>
        <Button variant="outline" size="sm" onClick={() => setIsAdding(true)}>
          <Plus className="h-4 w-4" /> Anotar
        </Button>
      </CardHeader>

      <Notice status={status} />

      {hasHistory ? (
        <>
          <DividendChart key={month} history={history} />
          <p className="mt-3 text-[13px] text-muted">
            <strong className="money font-semibold text-ink">{formatCurrencyBRL(historyReceived)}</strong> recebidos
            nesses 12 meses
            {announced > 0 && (
              <>
                {" · "}
                <strong className="money font-semibold text-ink">{formatCurrencyBRL(announced)}</strong> anunciados
                ainda por receber
              </>
            )}
            .
          </p>
          <PassiveCoverage coverage={coverage} />
        </>
      ) : (
        <div className="flex flex-1 items-center justify-center rounded-[20px] border border-dashed border-ink/20 px-4 py-10 text-center">
          <p className="max-w-sm text-[13px] text-muted">
            Nenhum provento nos 12 meses até {monthName(month)}.
            {announced > 0 && ` Há ${formatCurrencyBRL(announced)} anunciados para depois.`}
          </p>
        </div>
      )}

      {payments.length > 0 && (
        <ul className="mt-4">
          {payments.map((payment, index) => (
            <PaymentRow key={`${payment.assetId}-${payment.paymentDate}-${payment.label}-${index}`} payment={payment} />
          ))}
        </ul>
      )}

      <p className="mt-auto pt-3 text-[12px] text-faint">
        Valores brutos (o JCP tem imposto retido na fonte), pela quantidade que você tinha na data-com.
        {since && ` A brapi é consultada de ${dayMonthLabel(since)}/${since.slice(0, 4)} em diante.`}
      </p>

      {isAdding && (
        <Sheet title="Anotar provento" onClose={() => setIsAdding(false)}>
          <DividendForm key={month} month={month} assets={assets} onClose={() => setIsAdding(false)} />
        </Sheet>
      )}
    </Card>
  );
}
