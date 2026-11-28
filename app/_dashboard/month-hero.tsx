"use client";

import { useState } from "react";
import { ArrowDownRight, ArrowUpRight, ChevronLeft, ChevronRight, Pencil } from "lucide-react";

import { BigMoney } from "@/components/ui/big-money";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Sheet } from "@/components/ui/sheet";
import { dayMonthLabel, getDueDate, monthName, parseMonthKey, shiftMonth } from "@/lib/month";
import { cn, formatCurrencyBRL, round2 } from "@/lib/utils";
import type { MonthSummary } from "@/types/expense";
import type { CycleEarnings, Income, MonthBalance } from "@/types/income";
import type { MonthKey } from "@/types/month";

import { IncomeTrack, MonthRuler } from "./month-ruler";
import { WorkSettingsForm } from "./work-settings-form";

interface MonthHeroProps {
  summary: MonthSummary;
  /** Total do mês anterior, para a variação. */
  previousTotal: number;
  balance: MonthBalance;
  /** O ciclo que forma o salário do mês na tela. */
  earnings: CycleEarnings;
  work: Pick<Income, "hourlyRate" | "hoursPerDay">;
  /** Quanto vale um dia normal de trabalho. */
  dailyPlan: number;
  /** O mês das contas que estão para pagar. */
  openMonth: MonthKey;
  /** "YYYY-MM-DD" de hoje. */
  today: string;
  onMonthChange: (month: MonthKey) => void;
  className?: string;
}

const percent = new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 0 });

/** Um brilho verde-limão e anéis discretos saindo do canto de cima. */
const GLOW = {
  backgroundImage: [
    "radial-gradient(circle at 100% 0%, color-mix(in srgb, var(--lime) 42%, transparent), transparent 46%)",
    "repeating-radial-gradient(circle at 100% 0%, transparent 0 58px, color-mix(in srgb, var(--surplus) 20%, transparent) 58px 59px)",
  ].join(", "),
};

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Quando vencem as contas do mês. */
function describeDue(month: MonthKey, today: string): string {
  const due = getDueDate(month);
  if (due === today) return "Contas vencem hoje";
  return `Contas ${due < today ? "venceram" : "vencem"} em ${dayMonthLabel(due)}`;
}

function Money({ value }: { value: number }) {
  return <span className="money whitespace-nowrap text-ink">{formatCurrencyBRL(value)}</span>;
}

/** A frase que resume o mês: quanto se paga e quanto se recebe. */
function Headline({ total, balance, isPast }: { total: number; balance: MonthBalance; isPast: boolean }) {
  const { income, earned } = balance;
  // Sem nada por lançar, o salário deixa de ser uma previsão.
  const isLaunched = income !== null && income === earned;

  if (income === null) {
    return total > 0 ? (
      <>
        Foram <Money value={total} /> em contas, sem salário lançado.
      </>
    ) : (
      <>Sem contas e sem salário lançado neste mês.</>
    );
  }

  if (total === 0) {
    return (
      <>
        Nada para pagar neste mês. O salário {isLaunched ? "lançado" : "previsto"} é de <Money value={income} />.
      </>
    );
  }

  if (isPast) {
    return (
      <>
        Foram <Money value={total} /> em contas, com <Money value={income} /> de salário{" "}
        {isLaunched ? "lançado" : "previsto"}.
      </>
    );
  }

  return (
    <>
      Você paga <Money value={total} /> {isLaunched ? "e o salário lançado é" : "e deve receber"}{" "}
      <Money value={income} />.
    </>
  );
}

/** O número grande do mês: o que sobra, o que falta ou, sem salário, o total dos gastos. */
function describeResult(total: number, balance: MonthBalance) {
  const { income, earned } = balance;

  if (income === null) {
    return { label: "Gastos do mês", value: total, tone: "text-ink", detail: "Sem salário lançado neste mês." };
  }

  const result = round2(income - total);
  const covers = result >= 0;
  const isLaunched = income === earned;
  const detail =
    total === 0
      ? "Sem gastos neste mês."
      : covers
        ? `${percent.format(total / income)} da renda vai para as contas.`
        : `O salário ${isLaunched ? "lançado" : "previsto"} não cobre as contas do mês.`;

  return {
    label: covers ? (isLaunched ? "Sobra" : "Sobra prevista") : "Faltam",
    value: Math.abs(result),
    tone: covers ? "text-ink" : "text-bad",
    detail,
  };
}

/** O mês escolhido: quanto custa, quanto se recebe e pra onde vai. */
export function MonthHero(props: MonthHeroProps) {
  const { summary, previousTotal, balance, earnings, work, dailyPlan, openMonth, today, className } = props;
  const { onMonthChange } = props;
  const { month, total, fixedTotal, installmentTotal, singleTotal } = summary;
  const [isEditingWork, setIsEditingWork] = useState(false);
  const { year } = parseMonthKey(month);
  const difference = previousTotal > 0 && total > 0 ? round2(total - previousTotal) : 0;
  const result = describeResult(total, balance);
  const { income } = balance;
  const weekdays = earnings.days.filter((day) => day.planned > 0);
  // A régua e a barra da renda dividem a escala: o maior entre gastos, salário e plano.
  const scale = Math.max(total, income ?? 0, income === null ? 0 : earnings.plan);
  const DifferenceIcon = difference < 0 ? ArrowDownRight : ArrowUpRight;

  return (
    <Card id="mes" className={cn("relative overflow-hidden sm:p-8 xl:p-[52px]", className)} style={GLOW}>
      <div className="flex flex-wrap items-end justify-between gap-x-14 gap-y-7">
        <div className="min-w-0 flex-[1_1_480px]">
          <p className="eyebrow flex flex-wrap gap-x-2.5">
            <span>
              Ciclo {dayMonthLabel(earnings.start)} → {dayMonthLabel(earnings.end)}
            </span>
            <span>· {describeDue(month, today)}</span>
          </p>

          <div className="mt-4 flex items-center gap-2 sm:gap-3">
            <Button variant="outline" size="icon" onClick={() => onMonthChange(shiftMonth(month, -1))} aria-label="Mês anterior">
              <ChevronLeft className="h-5 w-5" />
            </Button>
            {/* A largura mínima segura as setas no lugar enquanto o nome do mês muda. */}
            <h1
              aria-live="polite"
              className="display flex min-w-0 flex-1 flex-col items-center text-[clamp(34px,10vw,48px)] leading-none tracking-[-0.045em] text-ink sm:min-w-[7.1em] sm:flex-none sm:flex-row sm:justify-center sm:gap-x-[0.25em] sm:text-[clamp(40px,5.8vw,76px)]"
            >
              <span>{capitalize(monthName(month))}</span>
              <span className="text-[0.55em] font-medium text-faint sm:text-[1em]">{year}</span>
            </h1>
            <Button variant="outline" size="icon" onClick={() => onMonthChange(shiftMonth(month, 1))} aria-label="Próximo mês">
              <ChevronRight className="h-5 w-5" />
            </Button>
          </div>

          <p className="mt-5 max-w-[28em] text-[clamp(18px,2.4vw,27px)] font-medium leading-snug tracking-[-0.02em] text-muted">
            <Headline total={total} balance={balance} isPast={month < openMonth} />
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            {month !== openMonth && (
              <Button onClick={() => onMonthChange(openMonth)}>Mês atual</Button>
            )}
            {Math.abs(difference) >= 0.01 && (
              <span
                className={cn(
                  "inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line px-4 py-2 text-[13px] font-medium sm:text-[14px]",
                  difference < 0 ? "text-good" : "text-bad"
                )}
              >
                <DifferenceIcon className="h-4 w-4 flex-none" aria-hidden />
                {difference > 0 ? "+" : "−"}
                {formatCurrencyBRL(Math.abs(difference))} que {monthName(shiftMonth(month, -1)).slice(0, 3)} (
                {formatCurrencyBRL(previousTotal)})
              </span>
            )}
            <Button
              variant="outline"
              onClick={() => setIsEditingWork(true)}
              aria-label="Mudar valor da hora e horas por dia"
              className="text-[13px] sm:text-[14px]"
            >
              <Pencil className="h-4 w-4" /> {formatCurrencyBRL(work.hourlyRate)}/h ·{" "}
              {work.hoursPerDay.toLocaleString("pt-BR")}h por dia
            </Button>
          </div>
        </div>

        <div className="min-w-0 flex-[0_1_auto]">
          <p className="eyebrow">{result.label}</p>
          <p className={cn("display mt-1 text-[clamp(40px,5.6vw,68px)] leading-none tracking-[-0.045em]", result.tone)}>
            <BigMoney value={result.value} />
          </p>
          <p className="mt-2 text-[14px] text-muted">{result.detail}</p>
        </div>
      </div>

      <div className="mt-9 sm:mt-12">
        <MonthRuler
          fixed={fixedTotal}
          installments={installmentTotal}
          singles={singleTotal}
          income={income}
          scale={scale}
        />
      </div>

      {income !== null && (
        <div className="mt-7">
          <IncomeTrack
            income={income}
            earned={earnings.total}
            plan={earnings.plan}
            workedDays={earnings.workedDays}
            openDays={weekdays.filter((day) => day.amount === null).length}
            workDays={weekdays.length}
            dailyPlan={dailyPlan}
            scale={scale}
          />
        </div>
      )}

      {isEditingWork && (
        <Sheet title="Valor da hora" onClose={() => setIsEditingWork(false)}>
          <WorkSettingsForm
            hourlyRate={work.hourlyRate}
            hoursPerDay={work.hoursPerDay}
            onDone={() => setIsEditingWork(false)}
          />
        </Sheet>
      )}
    </Card>
  );
}
