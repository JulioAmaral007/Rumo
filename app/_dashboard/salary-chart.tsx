"use client";

import { dayLabel, dayMonthLabel } from "@/lib/month";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import type { Coverage, CycleEarnings } from "@/types/income";

import { monthColumns } from "./chart-parts";
import { useScrub } from "./use-scrub";

interface SalaryChartProps {
  earnings: CycleEarnings;
  /** As contas do mês: a linha que o salário precisa alcançar. */
  expenses: number;
  coverage: Coverage;
  /** "YYYY-MM-DD" de hoje. */
  today: string;
}

/** Folga acima do maior valor, para o rótulo do fim do ciclo não cair sobre a linha. */
const HEADROOM = 1.16;
/** Daqui para a direita, o rótulo do ponto cresce para a esquerda, para não sair do desenho. */
const LABEL_FLIP_PERCENT = 68;

/**
 * O salário subindo ao longo do ciclo: cheio até o último dia lançado, pontilhado no que ainda é previsto, contra a
 * linha das contas. Arrastar (ou passar o mouse) lê o acumulado de qualquer dia no canto de cima.
 */
export function SalaryChart({ earnings, expenses, coverage, today }: SalaryChartProps) {
  const { days, total, forecast, end } = earnings;
  const count = days.length;
  const scrub = useScrub(count);

  const domain = Math.max(1, total, forecast, expenses) * HEADROOM;
  const toY = (value: number) => 100 - (value / domain) * 100;
  // Ciclo fechado: o desenho do ganho vai até o fim dele, com o que foi lançado.
  const lastIndex = end < today ? count - 1 : days.findLastIndex((day) => day.amount !== null && day.date <= today);

  const earned = days.slice(0, lastIndex + 1).map((day, index) => `${index + 0.5},${toY(day.accumulated)}`);
  const ahead = days
    .slice(lastIndex + 1)
    .map((day, index) => `${lastIndex + 1.5 + index},${toY(day.projected)}`);
  if (lastIndex >= 0) ahead.unshift(`${lastIndex + 0.5},${toY(days[lastIndex].accumulated)}`);

  const coverDate = coverage.coveredOn ?? coverage.expectedOn;
  const coverIndex = expenses > 0 && coverDate ? days.findIndex((day) => day.date === coverDate) : -1;
  const coverX = ((coverIndex + 0.5) / count) * 100;
  const billsY = toY(expenses);

  const shown = scrub.index === null ? null : days[scrub.index];
  const isShownAhead = scrub.index !== null && scrub.index > lastIndex;
  const summary = `Ganho acumulado de ${formatCurrencyBRL(total)}. No previsto, chega a ${formatCurrencyBRL(forecast)} em ${dayMonthLabel(end)}${expenses > 0 ? `, contra ${formatCurrencyBRL(expenses)} de contas` : ""}.`;

  return (
    <div role="img" aria-label={summary} className="relative h-[180px] lg:h-auto lg:min-h-[140px] lg:flex-1">
      <svg viewBox={`0 0 ${count} 100`} preserveAspectRatio="none" aria-hidden className="absolute inset-0 h-full w-full overflow-visible">
        {earned.length > 0 && (
          <path d={`M0.5,100L${earned.join("L")}L${lastIndex + 0.5},100Z`} className="fill-chart-soft opacity-55" />
        )}
        {expenses > 0 && (
          <path d={`M0,${billsY}L${count},${billsY}`} vectorEffect="non-scaling-stroke" fill="none" stroke="var(--bad)" strokeWidth="2" />
        )}
        {ahead.length > 1 && (
          <path
            d={`M${ahead.join("L")}`}
            vectorEffect="non-scaling-stroke"
            fill="none"
            stroke="var(--faint)"
            strokeWidth="2.5"
            strokeDasharray="2 6"
            strokeLinecap="round"
          />
        )}
        {earned.length > 0 && (
          <path
            d={`M${earned.join("L")}`}
            vectorEffect="non-scaling-stroke"
            fill="none"
            stroke="var(--good)"
            strokeWidth="3.5"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        )}
      </svg>

      {expenses > 0 && (
        <span aria-hidden className="absolute left-0 text-[12.5px] font-semibold text-bad sm:text-[13px]" style={{ top: `calc(${billsY}% - 24px)` }}>
          Contas do mês, {formatCurrencyBRL(expenses)}
        </span>
      )}

      {/* Lugar fixo: em repouso diz onde o ciclo chega; com o dedo no gráfico, o dia sob ele. */}
      <span aria-hidden className="absolute top-0 right-0 text-[12.5px] font-semibold text-muted sm:text-[13px]">
        {shown ? (
          <>
            {dayLabel(shown.date)}:{" "}
            <span className="text-ink">{formatCurrencyBRL(isShownAhead ? shown.projected : shown.accumulated)}</span>
            {isShownAhead && " previsto"}
          </>
        ) : (
          <>
            {formatCurrencyBRL(forecast)} em {dayMonthLabel(end)}
          </>
        )}
      </span>

      {scrub.index !== null && (
        <span aria-hidden className="absolute inset-y-7 w-px bg-faint" style={{ left: `${((scrub.index + 0.5) / count) * 100}%` }} />
      )}

      {lastIndex >= 0 && (
        <span
          aria-hidden
          className="motion-size absolute h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-surface bg-good"
          style={{ left: `${((lastIndex + 0.5) / count) * 100}%`, top: `${toY(days[lastIndex].accumulated)}%` }}
        />
      )}

      {/* Já coberto, a linha do ganho passa acima da das contas dali em diante: o rótulo vai para o outro lado. */}
      {coverIndex >= 0 && (
        <>
          <span
            aria-hidden
            className="motion-size absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-bad bg-surface"
            style={{ left: `${coverX}%`, top: `${billsY}%` }}
          />
          <span
            aria-hidden
            className={cn(
              "absolute text-[12.5px] font-bold whitespace-nowrap text-ink sm:text-[13px]",
              (coverage.coveredOn !== null || coverX > LABEL_FLIP_PERCENT) && "-translate-x-full"
            )}
            style={{ left: `${coverX}%`, top: `calc(${billsY}% ${coverage.coveredOn === null ? "+ 12px" : "- 26px"})` }}
          >
            {dayMonthLabel(days[coverIndex].date)}
            <span className="max-sm:hidden">, contas cobertas</span>
          </span>
        </>
      )}

      <div className="absolute inset-0 grid touch-pan-y select-none" style={monthColumns(count)} aria-hidden {...scrub.handlers}>
        {days.map((day) => (
          <span key={day.date} />
        ))}
      </div>
    </div>
  );
}
