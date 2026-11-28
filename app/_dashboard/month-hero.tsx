"use client";

import { useState } from "react";
import { ArrowDownRight, ArrowUpRight, ChevronLeft, ChevronRight, Pencil, Plus, TriangleAlert } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { dayMonthLabel, getDueDate, monthLabel, monthName, shiftMonth } from "@/lib/month";
import { cn, formatCurrencyBRL, round2 } from "@/lib/utils";
import type { MonthSummary } from "@/types/expense";
import type { CycleEarnings, Income, MonthBalance } from "@/types/income";
import type { MonthKey } from "@/types/month";

import { wholeCurrency } from "./chart-parts";
import { MonthRing } from "./month-ring";
import { PaymentTrail } from "./payment-trail";
import { WorkSettingsForm } from "./work-settings-form";

interface MonthHeroProps {
  summary: MonthSummary;
  /** Total do mês anterior, para a variação. */
  previousTotal: number;
  balance: MonthBalance;
  /** O ciclo que forma o salário do mês na tela. */
  earnings: CycleEarnings;
  work: Pick<Income, "hourlyRate" | "hoursPerDay">;
  /** O mês das contas que estão para pagar. */
  openMonth: MonthKey;
  /** "YYYY-MM-DD" de hoje. */
  today: string;
  onMonthChange: (month: MonthKey) => void;
  onAddExpense: () => void;
  /** Leva ao lançamento de um dia do ciclo na tela. */
  onLogDay: (date: string) => void;
  className?: string;
}

const arrowClass =
  "flex h-8 w-8 flex-none cursor-pointer items-center justify-center rounded-md text-ink transition-colors hover:bg-ink/5";

const percent = new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 0 });

/** O rótulo do salário usado na comparação: só o que foi lançado, ou ainda contando dias previstos. */
function incomeLabel({ income, earned }: MonthBalance): string {
  return earned !== null && income === earned ? "Salário lançado" : "Salário previsto";
}

/** Quando vencem as contas do mês. */
function describeDue(month: MonthKey, today: string): string {
  const due = getDueDate(month);
  if (due === today) return "vence hoje";
  return `${due < today ? "venceu" : "vence"} em ${dayMonthLabel(due)}`;
}

/** O que vai no centro do anel e na legenda, para cada situação da renda. */
function describeCoverage(summary: MonthSummary, balance: MonthBalance) {
  const { total } = summary;
  const salary = balance.income;

  if (salary === null) {
    return {
      salary,
      label: null,
      result: null,
      ring: { caption: "no mês", value: wholeCurrency.format(total), detail: "sem salário lançado", tone: "text-ink" },
    };
  }

  const result = round2(salary - total);
  const covers = result >= 0;
  const tone = covers ? "text-good" : "text-bad";
  const detail = total === 0 || salary === 0 ? "sem gastos" : `${percent.format(total / salary)} da renda`;

  return {
    salary,
    label: incomeLabel(balance),
    result: { text: covers ? "Sobra" : "Falta", value: Math.abs(result), tone },
    ring: { caption: covers ? "sobra" : "falta", value: wholeCurrency.format(Math.abs(result)), detail, tone },
  };
}

/**
 * Num ciclo já fechado, os dias úteis sem lançamento continuam contando como previsto: a sobra
 * depende deles. Diz quantos são, quanto valem e leva ao primeiro.
 */
function PendingDaysNotice({ earnings, onLogDay }: { earnings: CycleEarnings; onLogDay: (date: string) => void }) {
  const { days, pendingDays, forecast, total } = earnings;
  const first = days.find((day) => day.amount === null && day.planned > 0);
  if (!first) return null;
  const one = pendingDays === 1;

  return (
    <div className="flex items-center gap-2 rounded-md border border-dashed border-ink/25 px-3 py-2">
      <TriangleAlert className="h-3.5 w-3.5 flex-none text-ink" aria-hidden />
      <p className="min-w-0 flex-1 text-[11.5px] text-muted">
        <span className="font-semibold text-ink">
          Ciclo fechado, {pendingDays} {one ? "dia" : "dias"} sem lançamento.
        </span>{" "}
        {one ? "Ele entra" : "Eles entram"} no previsto: {formatCurrencyBRL(round2(forecast - total))}.
      </p>
      <Button size="sm" variant="outline" className="flex-none" onClick={() => onLogDay(first.date)}>
        Lançar
      </Button>
    </div>
  );
}

function LegendRow({ label, value, dot, note }: { label: string; value: string; dot: string; note?: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className={cn("h-2 w-2 flex-none rounded-[2px]", dot)} />
      <dt className="min-w-0 flex-1 text-[12px] leading-tight text-muted">
        {label}
        {note && <span className="ml-1 text-[11px]">{note}</span>}
      </dt>
      <dd className="money flex-none text-[13px] font-bold text-ink">{value}</dd>
    </div>
  );
}

/** O mês escolhido: quanto custa, quanto a renda cobre e quanto falta pagar. */
export function MonthHero(props: MonthHeroProps) {
  const { summary, previousTotal, balance, earnings, work, openMonth, today, className } = props;
  const { onMonthChange, onAddExpense, onLogDay } = props;
  const { month, total, fixedTotal, installmentTotal, singleTotal, paidTotal, remainingTotal } = summary;
  const [editingMonth, setEditingMonth] = useState<MonthKey | null>(null);
  // Trocar de mês fecha a edição: o formulário era do mês anterior.
  const isEditing = editingMonth === month;
  const occurrences = [...summary.fixed, ...summary.installments, ...summary.singles];
  const difference = previousTotal > 0 && total > 0 ? total - previousTotal : 0;
  const coverage = describeCoverage(summary, balance);
  const { earned, income } = balance;
  const hasPendingDays = income !== null && earnings.end < today && earnings.pendingDays > 0;
  const share = (value: number) => (total > 0 ? percent.format(value / total) : undefined);

  return (
    <Card id="mes" className={cn("flex flex-col gap-3", className)}>
      <div className="flex items-center">
        <button
          type="button"
          className={cn(arrowClass, "-ml-2")}
          onClick={() => onMonthChange(shiftMonth(month, -1))}
          aria-label="Mês anterior"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <h1 aria-live="polite" className="min-w-34 text-center font-display text-[14px] font-semibold text-ink">
          {monthLabel(month)}
        </h1>
        <button
          type="button"
          className={arrowClass}
          onClick={() => onMonthChange(shiftMonth(month, 1))}
          aria-label="Próximo mês"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
        {month !== openMonth && (
          <button
            type="button"
            onClick={() => onMonthChange(openMonth)}
            className="cursor-pointer rounded-md px-2 py-1 text-[12px] font-semibold text-accent transition-colors hover:bg-accent/10"
          >
            Mês atual
          </button>
        )}
        {/* No celular quem adiciona é a barra inferior. */}
        <Button size="sm" className="ml-auto hidden sm:inline-flex" onClick={onAddExpense}>
          <Plus className="h-4 w-4" /> Novo gasto
        </Button>
      </div>

      <div>
        <p className="text-[12px] text-muted">Gastos do mês · {describeDue(month, today)}</p>
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <p className="money text-[30px] font-bold leading-none tracking-[-0.03em] text-ink [font-variant-numeric:proportional-nums]">
            {formatCurrencyBRL(total)}
          </p>
          {Math.abs(difference) >= 0.01 && (
            <Badge tone={difference < 0 ? "good" : "bad"}>
              {difference < 0 ? <ArrowDownRight className="h-3 w-3" /> : <ArrowUpRight className="h-3 w-3" />}
              {formatCurrencyBRL(Math.abs(difference))} que {monthName(shiftMonth(month, -1)).slice(0, 3)}
            </Badge>
          )}
        </div>
      </div>

      {isEditing ? (
        <WorkSettingsForm
          hourlyRate={work.hourlyRate}
          hoursPerDay={work.hoursPerDay}
          onDone={() => setEditingMonth(null)}
        />
      ) : (
        <div className="flex flex-1 items-center gap-3 sm:gap-4">
          <MonthRing
            fixed={fixedTotal}
            installments={installmentTotal}
            singles={singleTotal}
            income={coverage.salary}
            caption={coverage.ring.caption}
            value={coverage.ring.value}
            detail={coverage.ring.detail}
            valueClassName={coverage.ring.tone}
          />
          <div className="min-w-0 flex-1">
            <dl className="flex flex-col gap-1.5">
              {coverage.salary !== null && coverage.label && (
                <LegendRow label={coverage.label} value={formatCurrencyBRL(coverage.salary)} dot="bg-ink" />
              )}
              <LegendRow
                label="Fixos"
                note={coverage.salary === null ? share(fixedTotal) : undefined}
                value={formatCurrencyBRL(fixedTotal)}
                dot="bg-accent"
              />
              <LegendRow
                label="Parcelas"
                note={coverage.salary === null ? share(installmentTotal) : undefined}
                value={formatCurrencyBRL(installmentTotal)}
                dot="bg-parcel"
              />
              {singleTotal > 0 && (
                <LegendRow
                  label="Avulsos"
                  note={coverage.salary === null ? share(singleTotal) : undefined}
                  value={formatCurrencyBRL(singleTotal)}
                  dot="bg-single"
                />
              )}
              {coverage.result && (
                <div className="flex items-center gap-1.5 border-t border-line pt-1.5">
                  <dt className="min-w-0 flex-1 text-[12px] font-semibold text-ink">{coverage.result.text}</dt>
                  <dd className={cn("money flex-none text-[14px] font-bold", coverage.result.tone)}>
                    {formatCurrencyBRL(coverage.result.value)}
                  </dd>
                </div>
              )}
            </dl>
            <button
              type="button"
              onClick={() => setEditingMonth(month)}
              aria-label="Mudar valor da hora e horas por dia"
              className="-ml-2 mt-1.5 flex h-8 cursor-pointer items-center gap-1.5 rounded-md px-2 text-[12px] font-semibold text-muted transition-colors hover:bg-ink/5 hover:text-ink"
            >
              <Pencil className="h-3 w-3" /> {formatCurrencyBRL(work.hourlyRate)}/h ·{" "}
              {work.hoursPerDay.toLocaleString("pt-BR")}h por dia
            </button>
          </div>
        </div>
      )}

      {!isEditing && income !== null && (
        <p className="text-[11.5px] text-muted">
          Salário de {dayMonthLabel(earnings.start)} a {dayMonthLabel(earnings.end)}.
          {earned !== null && earned !== income && ` Já lançado: ${formatCurrencyBRL(earned)}.`}
        </p>
      )}

      {!isEditing && hasPendingDays && <PendingDaysNotice earnings={earnings} onLogDay={onLogDay} />}

      <div className="border-t border-line pt-3">
        {occurrences.length > 0 ? (
          <PaymentTrail
            key={month}
            occurrences={occurrences}
            paidTotal={paidTotal}
            remainingTotal={remainingTotal}
          />
        ) : (
          <p className="text-[12.5px] text-muted">Nada para pagar neste mês.</p>
        )}
      </div>
    </Card>
  );
}
