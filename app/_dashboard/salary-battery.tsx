"use client";

import { DollarSign } from "lucide-react";
import type { CSSProperties } from "react";

import { dayMonthLabel } from "@/lib/month";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import type { Coverage, CycleEarnings } from "@/types/income";

interface SalaryBatteryProps {
  earnings: CycleEarnings;
  /** As contas do mês: a marca que o salário precisa alcançar. */
  expenses: number;
  coverage: Coverage;
  /** "YYYY-MM-DD" de hoje. */
  today: string;
}

/** A cor da carga pelo quanto das contas já foi ganho: laranja abaixo da metade, amarelo até cobrir, verde depois. */
function getChargeColor(total: number, expenses: number): string {
  if (total >= expenses) return "bg-lime";
  return total >= expenses / 2 ? "bg-charge-mid" : "bg-charge-low";
}

/** Mantém o rótulo dentro da bateria: a 0% encosta pela esquerda na marca, a 100% pela direita. */
function anchorAt(percent: number): CSSProperties {
  return { left: `${percent}%`, transform: `translateX(-${percent}%)` };
}

/**
 * O salário do ciclo como uma bateria carregando: cheia com o que já foi ganho, tracejada no que ainda é previsto, com
 * uma marca no valor das contas. A bateria inteira é o maior entre o previsto e as contas.
 */
export function SalaryBattery({ earnings, expenses, coverage, today }: SalaryBatteryProps) {
  const { total, forecast, end } = earnings;

  const capacity = Math.max(1, total, forecast, expenses);
  const toPercent = (value: number) => (value / capacity) * 100;
  const billsPercent = toPercent(expenses);
  const coverDate = coverage.coveredOn ?? coverage.expectedOn;
  const isClosed = end < today;
  const isCharging = !isClosed && total > 0;
  const chargeColor = getChargeColor(total, expenses);
  const summary = `Ganho acumulado de ${formatCurrencyBRL(total)}. No previsto, chega a ${formatCurrencyBRL(forecast)} em ${dayMonthLabel(end)}${expenses > 0 ? `, contra ${formatCurrencyBRL(expenses)} de contas` : ""}.`;

  return (
    <div role="img" aria-label={summary} className="flex flex-col gap-2 lg:flex-1">
      <div aria-hidden className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[12.5px] font-semibold text-muted sm:text-[13px]">
        <span className="flex items-center gap-1.5">
          <span className={cn("size-3 rounded-[4px]", chargeColor)} />
          Já ganhou
        </span>
        <span className="flex items-center gap-1.5">
          {/* Ciclo fechado e todo lançado não tem parte tracejada para a marca apontar. */}
          {forecast > total && <span className="size-3 rounded-[4px] border border-dashed border-lime-line bg-lime-soft" />}
          {isClosed ? "Salário" : "Previsto"} {formatCurrencyBRL(forecast)}{isClosed ? ", fechado" : ""} em {dayMonthLabel(end)}
        </span>
      </div>

      {/* A folga em cima e embaixo é o lugar dos dois rótulos da marca das contas. */}
      <div aria-hidden className="flex flex-col justify-center py-8 lg:flex-1">
        <div className="flex h-20 gap-1 lg:h-auto lg:max-h-28 lg:min-h-16 lg:flex-1">
          <div className="flex min-w-0 flex-1 rounded-[22px] border-[3px] border-faint p-1.5">
            <div className="relative flex-1">
              <div
                className="motion-size absolute inset-y-0 left-0 rounded-[13px] border border-dashed border-lime-line bg-lime-soft"
                style={{ width: `${toPercent(forecast)}%` }}
              />
              <div
                className={cn("motion-size absolute inset-y-0 left-0 flex items-center justify-end overflow-hidden rounded-[13px]", chargeColor)}
                style={{ width: `${toPercent(total)}%` }}
              >
                {isCharging && (
                  <>
                    <span className="absolute inset-0 hidden bg-linear-to-r from-transparent via-surface/45 to-transparent motion-safe:block motion-safe:animate-charge" />
                    <DollarSign className="relative mr-2 size-6 flex-none text-on-lime" strokeWidth={2.75} />
                  </>
                )}
              </div>

              {expenses > 0 && (
                <>
                  <span
                    className="motion-size absolute -inset-y-3 w-[3px] -translate-x-1/2 rounded-full bg-ink ring-2 ring-surface"
                    style={{ left: `${billsPercent}%` }}
                  />
                  <span
                    className="absolute bottom-[calc(100%+18px)] text-[12.5px] font-semibold whitespace-nowrap text-ink sm:text-[13px]"
                    style={anchorAt(billsPercent)}
                  >
                    Contas do mês, {formatCurrencyBRL(expenses)}
                  </span>
                  {coverDate && (
                    <span
                      className="absolute top-[calc(100%+18px)] text-[12.5px] font-bold whitespace-nowrap text-ink sm:text-[13px]"
                      style={anchorAt(billsPercent)}
                    >
                      {dayMonthLabel(coverDate)}, contas cobertas
                    </span>
                  )}
                </>
              )}
            </div>
          </div>
          {/* O polo da bateria. */}
          <span className="my-auto h-8 w-2 flex-none rounded-r-lg bg-faint" />
        </div>
      </div>
    </div>
  );
}
