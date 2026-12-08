import { ClipboardCheck, TriangleAlert } from "lucide-react";

import { BigMoney } from "@/components/ui/big-money";
import { Card, CardHeader } from "@/components/ui/card";
import { dayMonthLabel, monthName } from "@/lib/month";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import type { Income } from "@/types/income";
import type { MonthClose } from "@/types/overview";

import { LegendItem, legendClass } from "./month-ruler";

interface MonthCloseCardProps {
  close: MonthClose;
  work: Pick<Income, "hourlyRate" | "hoursPerDay">;
  className?: string;
}

/** "R$ 120,00 a mais" / "a menos": a diferença sempre com a direção escrita. */
function moreOrLess(value: number): string {
  return `${formatCurrencyBRL(Math.abs(value))} ${value >= 0 ? "a mais" : "a menos"}`;
}

/** Uma barra na escala comum, com o traço dos gastos por cima. */
function Bar({ label, value, scale, className }: { label: string; value: number; scale: number; className: string }) {
  return (
    <div>
      <p className="mb-1.5 flex items-baseline justify-between gap-3 text-[12.5px] text-muted">
        {label}
        <span className="money text-[14px] font-semibold text-ink">{formatCurrencyBRL(value)}</span>
      </p>
      <div className="h-3.5 rounded-full bg-sunken" aria-hidden>
        <span
          className={cn("block h-full min-w-1 rounded-full motion-size", className)}
          style={{ width: `${(value / scale) * 100}%` }}
        />
      </div>
    </div>
  );
}

/**
 * O resultado de um mês cujo ciclo de salário já fechou: o previsto (o plano), o que entrou e o que sobrou depois
 * dos gastos. As duas barras e o traço dos gastos dividem a mesma escala.
 */
export function MonthCloseCard({ close, work, className }: MonthCloseCardProps) {
  const { planned, earned, expenses, left, plannedLeft, difference, unloggedDays, daysOff } = close;
  const scale = Math.max(planned, earned, expenses, 1);

  return (
    <Card aria-label={`Fechamento de ${monthName(close.month)}`} className={className}>
      <CardHeader
        variant="panel"
        icon={ClipboardCheck}
        title={`Fechamento de ${monthName(close.month)}`}
        aside={`ciclo de ${dayMonthLabel(close.start)} a ${dayMonthLabel(close.end)}`}
      />

      <div className="grid gap-5 @container lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-8">
        <div className="rounded-[20px] bg-sunken px-[18px] py-4">
          <p className="text-[13px] text-muted">{left >= 0 ? "Sobrou" : "Faltou"}</p>
          <p className={cn("display mt-0.5 text-[clamp(32px,3.4vw,44px)] leading-tight", left >= 0 ? "text-ink" : "text-bad")}>
            <BigMoney value={Math.abs(left)} />
          </p>
          <p className="mt-1 text-[13px] text-muted">
            Entrou {formatCurrencyBRL(earned)} e os gastos foram {formatCurrencyBRL(expenses)}.
          </p>
          <p className="mt-1.5 text-[13px] text-muted">
            O plano {plannedLeft >= 0 ? "deixava sobrar" : "deixava faltar"} {formatCurrencyBRL(Math.abs(plannedLeft))}
            {difference === 0 ? "; entrou exatamente o previsto." : `; entrou ${moreOrLess(difference)} que o previsto.`}
          </p>
        </div>

        <div className="min-w-0">
          <div className="relative space-y-4">
            <Bar label="Previsto" value={planned} scale={scale} className="bg-planned" />
            <Bar label="Entrou" value={earned} scale={scale} className="bg-ink" />
            {/* O traço dos gastos cruza as duas barras: quem fica antes dele não cobriu o mês. */}
            <span
              aria-hidden
              className="absolute -inset-y-1 w-0 -translate-x-1/2 border-l-2 border-dashed border-ink motion-size"
              style={{ left: `${(expenses / scale) * 100}%` }}
            />
          </div>
          <ul className={legendClass}>
            <LegendItem dot="bg-planned" label="Previsto" value={formatCurrencyBRL(planned)} note="todos os dias úteis" />
            <LegendItem dot="bg-ink" label="Entrou" value={formatCurrencyBRL(earned)} note="o que foi lançado" />
            <LegendItem
              dot="border-2 border-dashed border-ink"
              label="Gastos"
              value={formatCurrencyBRL(expenses)}
              note="o traço pontilhado"
            />
          </ul>
        </div>
      </div>

      {unloggedDays > 0 && (
        <p className="mt-5 flex items-start gap-2 text-[13px] text-bad">
          <TriangleAlert className="mt-0.5 h-4 w-4 flex-none" aria-hidden />
          <span>
            {unloggedDays} {unloggedDays === 1 ? "dia útil ficou" : "dias úteis ficaram"} sem lançamento e{" "}
            {unloggedDays === 1 ? "conta" : "contam"} como zero em &quot;Entrou&quot;. Se você trabalhou, lance{" "}
            {unloggedDays === 1 ? "o dia" : "os dias"} no calendário.
          </span>
        </p>
      )}
      <p className="mt-3 text-[12.5px] text-faint">
        O previsto usa a jornada de hoje ({formatCurrencyBRL(work.hourlyRate)} por hora, {work.hoursPerDay}h por dia).
        {daysOff > 0 && ` ${daysOff} ${daysOff === 1 ? "dia útil foi marcado" : "dias úteis foram marcados"} como "não trabalhei".`}
      </p>
    </Card>
  );
}
