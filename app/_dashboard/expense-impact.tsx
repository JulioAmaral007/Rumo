"use client";

import { useMemo, useSyncExternalStore } from "react";
import { ArrowRight } from "lucide-react";

import { monthName, todayDateValue } from "@/lib/month";
import { cn, formatCurrencyBRL, round2 } from "@/lib/utils";
import { dataStore } from "@/repositories/data-store";
import * as expenseService from "@/services/expense.service";
import { withHouseShare } from "@/services/house-share.service";
import * as incomeService from "@/services/income.service";
import type { ExpenseKind } from "@/types/expense";
import type { MonthKey } from "@/types/month";

interface ExpenseImpactProps {
  month: MonthKey;
  kind: ExpenseKind;
  /** Quanto o gasto muda no mês: o valor novo menos o que já estava lá (ao cadastrar, o valor inteiro). */
  delta: number;
  /** Frase que diz em quais meses o gasto conta. */
  hint: string | null;
}

/** As partes do mês: o que já está gasto, cada tipo à parte, e a renda que o mês tem (ou `null` sem salário). */
function useMonthBase(month: MonthKey) {
  const state = useSyncExternalStore(dataStore.subscribe, dataStore.getState, dataStore.getServerState);

  return useMemo(() => {
    if (state.status !== "ready") return null;
    const { expenses, income, linkedHouse } = state.data;
    const today = todayDateValue();
    const summary = expenseService.summarizeMonth(withHouseShare(expenses, linkedHouse, today), month);
    const balance = incomeService.getBalance(income, summary, today);
    return { summary, balance };
  }, [state, month]);
}

/** Soma `delta` ao tipo que ele muda, sem deixar nenhum ficar abaixo de zero. */
function applyDelta(totals: Record<ExpenseKind, number>, kind: ExpenseKind, delta: number) {
  return { ...totals, [kind]: Math.max(0, round2(totals[kind] + delta)) };
}

const SEGMENTS: { kind: ExpenseKind; className: string }[] = [
  { kind: "fixed", className: "bg-accent" },
  { kind: "installment", className: "bg-parcel" },
  { kind: "single", className: "bg-single" },
];

/**
 * A prévia do gasto sobre o mês: a sobra de antes, a de depois e a régua já com o gasto dentro. É o que confirma, antes
 * de salvar, se o mês aguenta. Sem salário conhecido (mês passado sem lançamentos), compara os gastos.
 */
export function ExpenseImpact({ month, kind, delta, hint }: ExpenseImpactProps) {
  const base = useMonthBase(month);
  if (!base) return null;

  const { summary, balance } = base;
  const totals = applyDelta(
    { fixed: summary.fixedTotal, installment: summary.installmentTotal, single: summary.singleTotal },
    kind,
    delta
  );
  const spent = totals.fixed + totals.installment + totals.single;
  const { income, balance: currentBalance } = balance;

  const hasIncome = income !== null && currentBalance !== null;
  const before = hasIncome ? currentBalance : summary.total;
  const after = hasIncome ? round2(income - spent) : round2(summary.total + delta);
  const label = hasIncome ? `Sobra prevista em ${monthName(month)}` : `Gastos de ${monthName(month)}`;
  const isShort = hasIncome && after < 0;

  // A régua usa a escala do maior entre gastos e renda: o que passa da renda fica hachurado.
  const domain = Math.max(income ?? 0, spent);
  const surplus = hasIncome ? Math.max(after, 0) : 0;
  const incomeAt = hasIncome && domain > 0 && income < spent ? (income / domain) * 100 : null;

  // Para quem lê com leitor de tela e para quem não distingue as cores: a mudança em palavras.
  const change = delta === 0 ? "" : delta > 0 ? `−${formatCurrencyBRL(delta)}` : `+${formatCurrencyBRL(-delta)}`;
  const isGain = delta < 0;

  return (
    <section
      aria-label="Impacto no mês"
      className="flex flex-col gap-3 rounded-[20px] bg-lime-soft p-4 ring-1 ring-inset ring-lime-line sm:p-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="eyebrow text-muted">{label}</p>
        {hint && <p className="text-[12px] text-muted sm:text-right">{hint}</p>}
      </div>

      <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5" aria-live="polite">
        {change && (
          <>
            <span className="money text-[14px] text-muted line-through">{formatCurrencyBRL(before)}</span>
            <ArrowRight className="h-4 w-4 flex-none text-muted" aria-hidden />
          </>
        )}
        <span className={cn("money display text-[20px] sm:text-[23px]", isShort ? "text-bad" : "text-ink")}>
          {formatCurrencyBRL(after)}
        </span>
        {change && (
          <span
            className={cn(
              "money rounded-full px-2.5 py-0.5 text-[12px] font-semibold",
              isGain ? "bg-lime text-on-lime" : "bg-bad/15 text-bad"
            )}
          >
            {change}
          </span>
        )}
        {isShort && <span className="text-[12px] font-medium text-bad">fica faltando</span>}
      </p>

      {domain > 0 && (
        <div className="relative hidden sm:block" aria-hidden>
          <div className="flex h-3.5 gap-[3px] overflow-hidden rounded-full">
            {SEGMENTS.filter((segment) => totals[segment.kind] > 0).map((segment) => (
              <span
                key={segment.kind}
                className={cn("min-w-1.5 basis-0 rounded-[4px] motion-size", segment.className)}
                style={{ flexGrow: totals[segment.kind] }}
              />
            ))}
            {surplus > 0 && (
              <span className="min-w-1.5 basis-0 rounded-[4px] bg-lime motion-size" style={{ flexGrow: surplus }} />
            )}
          </div>
          {incomeAt !== null && (
            <>
              <span
                className="hatch-over absolute inset-y-0 rounded-r-full border-2 border-bad"
                style={{ left: `${incomeAt}%`, width: `${100 - incomeAt}%` }}
              />
              <span
                className="absolute -inset-y-1.5 w-1 -translate-x-1/2 rounded-full bg-ink ring-2 ring-lime-soft"
                style={{ left: `${incomeAt}%` }}
              />
            </>
          )}
        </div>
      )}
    </section>
  );
}
