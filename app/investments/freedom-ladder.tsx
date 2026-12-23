import { useState } from "react";
import { Check } from "lucide-react";

import { monthName, shiftMonth } from "@/lib/month";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import { MAX_YEARS_TO_GOAL, type FreedomStep, type TimeToGoal } from "@/services/financial-freedom.service";
import type { MonthKey } from "@/types/month";

/** Quantas contas aparecem antes do "Ver todas". */
const VISIBLE_STEPS = 8;
/** A largura da barra mais longa, para sobrar lugar ao prazo ao lado dela. */
const LONGEST_BAR = 78;

const wholeReais = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

/** "1 mês", "8 meses", "1 ano", "15 anos". */
export function formatDuration(months: number): string {
  if (months < 12) return `${months} ${months === 1 ? "mês" : "meses"}`;
  const years = Math.round(months / 12);
  return `${years} ${years === 1 ? "ano" : "anos"}`;
}

/** O prazo em poucas palavras; na conta que se está alcançando, o mês em que chega ("dez/27"), se for perto. */
function formatEta(time: TimeToGoal, month: MonthKey, isCurrent: boolean): string {
  switch (time.kind) {
    case "reached":
      return "já paga";
    case "no-input":
      return "sem aportes";
    case "too-long":
      return `mais de ${MAX_YEARS_TO_GOAL} anos`;
    case "months": {
      if (isCurrent && time.months <= 24) {
        const arrival = shiftMonth(month, time.months);
        return `${monthName(arrival).slice(0, 3)}/${arrival.slice(2, 4)}`;
      }
      return formatDuration(time.months);
    }
  }
}

const GRID =
  "grid grid-cols-[minmax(0,96px)_minmax(0,1fr)_auto] items-center gap-x-2.5 @lg:grid-cols-[154px_minmax(0,1fr)_100px] @lg:gap-x-[18px]";

interface StepProps {
  step: FreedomStep;
  month: MonthKey;
  /** O prazo mais longo da escada, em meses: a escala das barras. */
  longest: number;
  /** A conta que sozinha pesa mais da metade da meta. */
  isHeaviest: boolean;
}

function Step({ step, month, longest, isHeaviest }: StepProps) {
  const { name, monthly, target, time, isCurrent, isReached } = step;
  const months = time.kind === "months" ? time.months : time.kind === "too-long" ? longest : 0;
  const width = isReached ? 4 : months > 0 ? Math.max((months / longest) * LONGEST_BAR, 2) : 0;
  return (
    <li className={cn(GRID, "min-h-14 border-t border-line py-1.5")}>
      <span className="flex min-w-0 flex-col">
        <span className="text-[15px] leading-tight font-semibold break-words text-ink">{name}</span>
        <span className="money text-[13px] text-muted">
          {formatCurrencyBRL(monthly)}
          <span className="hidden @lg:inline"> por mês</span>
        </span>
      </span>
      <span className="flex min-w-0 items-center gap-3">
        {width > 0 && (
          <span
            aria-hidden
            className={cn("h-[26px] min-w-1 shrink rounded-lg motion-size", isHeaviest ? "bg-bad" : "bg-chart-soft")}
            style={{ flexBasis: `${width}%` }}
          />
        )}
        {isReached && <Check className="h-4 w-4 flex-none text-good" strokeWidth={2.8} aria-hidden />}
        <strong className={cn("text-[15px] whitespace-nowrap", isHeaviest ? "text-bad" : "text-good", isCurrent && "font-extrabold")}>
          {formatEta(time, month, isCurrent)}
        </strong>
      </span>
      <span className="money text-right text-[14px] whitespace-nowrap text-muted">
        <span className="sr-only">Patrimônio </span>
        {wholeReais.format(target)}
      </span>
    </li>
  );
}

interface FreedomLadderProps {
  steps: FreedomStep[];
  month: MonthKey;
  /** O nome da conta que pesa mais da metade da meta; `null` sem nenhuma. */
  heaviestId: string | null;
}

/** A meta conta por conta, das menores às maiores: cada linha soma a conta às de cima. */
export function FreedomLadder({ steps, month, heaviestId }: FreedomLadderProps) {
  const [showAll, setShowAll] = useState(false);
  if (steps.length === 0) return null;
  const longest = Math.max(...steps.map((step) => (step.time.kind === "months" ? step.time.months : 0)), 1);
  // Recolhida, começa um pouco antes da conta que se está alcançando.
  const current = steps.findIndex((step) => step.isCurrent);
  const start = showAll ? 0 : Math.max(Math.min(current - 2, steps.length - VISIBLE_STEPS), 0);
  const visible = showAll ? steps : steps.slice(start, start + VISIBLE_STEPS);
  const hidden = steps.length - visible.length;
  return (
    <div>
      <div aria-hidden className={cn(GRID, "pb-2 text-[13px] text-muted")}>
        <span>Conta</span>
        <span>Tempo no ritmo de hoje</span>
        <span className="text-right">Patrimônio</span>
      </div>
      <ol>
        {visible.map((step) => (
          <Step key={step.id} step={step} month={month} longest={longest} isHeaviest={step.id === heaviestId} />
        ))}
      </ol>
      {(hidden > 0 || showAll) && steps.length > VISIBLE_STEPS && (
        <button
          type="button"
          onClick={() => setShowAll((value) => !value)}
          className="min-h-11 cursor-pointer text-[13px] font-semibold text-ink underline underline-offset-4"
        >
          {showAll ? "Ver menos" : `Ver todas as ${steps.length} contas`}
        </button>
      )}
    </div>
  );
}
