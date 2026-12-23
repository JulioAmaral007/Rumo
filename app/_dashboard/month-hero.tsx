"use client";

import { ArrowDownRight, ArrowUpRight } from "lucide-react";

import { BigMoney } from "@/components/ui/big-money";
import { Card } from "@/components/ui/card";
import { monthName, shiftMonth } from "@/lib/month";
import { cn, formatCurrencyBRL, round2 } from "@/lib/utils";
import type { MonthSummary } from "@/types/expense";
import type { MonthBalance } from "@/types/income";
import type { MonthKey } from "@/types/month";

import { MonthRuler } from "./month-ruler";

interface MonthHeroProps {
  summary: MonthSummary;
  /** Total do mês anterior, para a variação. */
  previousTotal: number;
  balance: MonthBalance;
  /** O mês do calendário em que estamos. */
  currentMonth: MonthKey;
  /** "YYYY-MM-DD" de hoje e o valor da hora, para o número subir com o cronômetro. */
  /** O ciclo do mês escolhido contém hoje: só nele o cronômetro soma. */
  className?: string;
}

const percent = new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 0 });

function Money({ value }: { value: number }) {
  return <span className="money whitespace-nowrap text-ink">{formatCurrencyBRL(value)}</span>;
}

/** A frase que resume o mês: quanto se paga. O salário já ganho é o número grande logo acima, não se repete aqui. */
function Headline({ total, balance, isPast }: { total: number; balance: MonthBalance; isPast: boolean }) {
  const { income } = balance;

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
      <>Nada para pagar neste mês.</>
    );
  }

  if (isPast) {
    return (
      <>
        Foram <Money value={total} /> em contas.
      </>
    );
  }

  return (
    <>
      Você paga <Money value={total} /> em contas.
    </>
  );
}

/**
 * O número grande do mês: o salário já ganho (o que foi lançado no ciclo). A sobra prevista, que ficava aqui, está no
 * card "Salário do ciclo"; a frase ao lado continua dizendo se o salário cobre as contas.
 */
function describeResult(total: number, balance: MonthBalance) {
  const { income } = balance;
  const value = balance.earned ?? 0;

  if (income === null) {
    // A frase de cima já diz que não há salário lançado.
    return { label: "Salário já ganho", value, detail: "" };
  }

  const detail =
    total === 0
      ? // A frase de cima já diz que não há o que pagar.
        ""
      : value > 0 && round2(value - total) >= 0
        ? `Isso é ${percent.format(total / value)} do que você ganhou.`
        : "Isso é mais do que você ganhou.";

  return { label: "Salário já ganho", value, detail };
}

/** O resumo do mês escolhido: o salário já ganho, a frase que o explica e pra onde vai o salário. */
export function MonthHero(props: MonthHeroProps) {
  const { summary, previousTotal, balance, currentMonth, className } = props;
  const { month, total, fixedTotal, installmentTotal, singleTotal } = summary;
  const difference = previousTotal > 0 && total > 0 ? round2(total - previousTotal) : 0;
  const result = describeResult(total, balance);
  // A régua parte do salário já ganho, não do previsto; sem salário conhecido ela mostra só os gastos.
  const earned = balance.income === null ? null : (balance.earned ?? 0);
  // A régua usa a escala do maior entre os gastos e o que entrou.
  const scale = Math.max(total, earned ?? 0);
  const DifferenceIcon = difference < 0 ? ArrowDownRight : ArrowUpRight;

  return (
    <Card className={cn("relative flex flex-col justify-between gap-8 overflow-hidden hero-surface sm:p-8", className)}>
      <div className="flex flex-col gap-3">
        <p className="eyebrow text-[13px] font-semibold text-muted">{result.label}</p>
        <p className="display text-[clamp(52px,7vw,76px)] leading-none tracking-[-0.045em] text-ink">
          <BigMoney value={result.value} />
        </p>
        <p className="mt-1 max-w-[34em] text-[16px] leading-relaxed text-muted sm:text-[18px]">
          <Headline total={total} balance={balance} isPast={month < currentMonth} /> {result.detail}
        </p>

        {Math.abs(difference) >= 0.01 && (
          <span
            className={cn(
              "inline-flex min-h-9 items-center gap-1.5 self-start rounded-full border border-line px-3.5 py-1.5 text-[13px] font-medium",
              difference < 0 ? "text-good" : "text-bad"
            )}
          >
            <DifferenceIcon className="h-3.5 w-3.5 flex-none" aria-hidden />
            {formatCurrencyBRL(Math.abs(difference))} {difference > 0 ? "a mais" : "a menos"} que em{" "}
            {monthName(shiftMonth(month, -1))}
          </span>
        )}
      </div>

      <MonthRuler
        fixed={fixedTotal}
        installments={installmentTotal}
        singles={singleTotal}
        income={earned}
        scale={scale}
      />
    </Card>
  );
}
