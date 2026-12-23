import { Check, Lightbulb } from "lucide-react";

import { monthName, shiftMonth } from "@/lib/month";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import type { BiggestBillInsight, FreedomStep, TimeToGoal } from "@/services/financial-freedom.service";
import { MAX_YEARS_TO_GOAL } from "@/services/financial-freedom.service";
import type { MonthKey } from "@/types/month";

import { formatShareExact } from "./asset-format";

const percentFormat = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });

/** Só as próximas metas: as de depois estão longe demais para dizer algo hoje. */
const VISIBLE_STEPS = 5;

/** "1 mês", "8 meses", "1 ano", "15 anos". */
function formatDuration(months: number): string {
  if (months < 12) return `${months} ${months === 1 ? "mês" : "meses"}`;
  const years = Math.round(months / 12);
  return `${years} ${years === 1 ? "ano" : "anos"}`;
}

/** O prazo em poucas palavras: "~3 anos"; no degrau atual, o mês em que chega ("nov/27"). */
function formatEta(time: TimeToGoal, month: MonthKey, isCurrent: boolean): string {
  switch (time.kind) {
    case "reached":
      return "feito";
    case "no-input":
      return "sem aportes";
    case "too-long":
      return `mais de ${MAX_YEARS_TO_GOAL} anos`;
    case "months": {
      if (isCurrent) {
        const arrival = shiftMonth(month, time.months);
        return `${monthName(arrival).slice(0, 3)}/${arrival.slice(2, 4)}`;
      }
      return `~${formatDuration(time.months)}`;
    }
  }
}

/** "cerca de 15 anos"; para o texto corrido do insight. */
function formatSpan(time: TimeToGoal): string {
  if (time.kind === "months") {
    return time.months < 12 ? formatDuration(time.months) : `cerca de ${formatDuration(time.months)}`;
  }
  return time.kind === "too-long" ? `mais de ${MAX_YEARS_TO_GOAL} anos` : "sem prazo";
}

function Step({ step, index, month, netWorth }: { step: FreedomStep; index: number; month: MonthKey; netWorth: number }) {
  const { isCurrent, isReached } = step;
  return (
    <li className="relative flex gap-3.5 py-[9px]">
      <div
        aria-hidden
        className={cn(
          "z-10 grid h-7 w-7 flex-none place-items-center rounded-full border-2 text-[12px] font-bold",
          isCurrent
            ? "border-ink bg-ink text-on-ink"
            : isReached
              ? "border-slice-1 bg-lime-soft text-good"
              : "border-line bg-surface text-muted",
        )}
      >
        {isReached ? <Check className="h-3.5 w-3.5" strokeWidth={2.8} /> : index + 1}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex items-baseline justify-between gap-3">
          <span className={cn("text-[15px]", isCurrent ? "font-semibold text-ink" : "font-medium text-muted")}>
            {step.name} <span className="money text-[13px] font-normal text-muted">{formatCurrencyBRL(step.monthly)}/mês</span>
          </span>
          <span className={cn("whitespace-nowrap text-[14px] font-semibold", isCurrent ? "text-good" : "text-muted")}>
            {formatEta(step.time, month, isCurrent)}
          </span>
        </div>
        <span className="text-[12px] text-muted">
          Patrimônio de {formatCurrencyBRL(step.target)}
          {isCurrent && ` · você tem ${formatCurrencyBRL(netWorth)}, ${formatShareExact(step.progress)}`}
        </span>
        {isCurrent && (
          <div aria-hidden className="h-2 overflow-hidden rounded-full bg-ink/10">
            <div className="motion-size h-full rounded-full bg-slice-1" style={{ width: `${step.progress * 100}%` }} />
          </div>
        )}
      </div>
    </li>
  );
}

/** "Conta por conta": a meta em degraus, das menores às maiores, cada um somando a conta às de baixo. */
export function FreedomLadder({ steps, month, netWorth }: { steps: FreedomStep[]; month: MonthKey; netWorth: number }) {
  if (steps.length === 0) return null;
  // Começa na meta atual; perto do fim (ou com tudo pago), completa com as já alcançadas.
  const lastStart = Math.max(steps.length - VISIBLE_STEPS, 0);
  const current = steps.findIndex((step) => step.isCurrent);
  const start = current < 0 ? lastStart : Math.min(current, lastStart);
  const visible = steps.slice(start, start + VISIBLE_STEPS);
  const later = steps.length - start - visible.length;
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h3 className="text-[15px] font-semibold text-ink">Conta por conta</h3>
        <span className="text-[13px] text-muted">cada degrau soma a conta às de cima</span>
      </div>
      <ol className="relative flex flex-col">
        <div aria-hidden className="absolute top-6 bottom-6 left-[13px] w-0.5 bg-line" />
        {visible.map((step, index) => (
          <Step key={step.id} step={step} index={start + index} month={month} netWorth={netWorth} />
        ))}
      </ol>
      {later > 0 && (
        <p className="text-[12.5px] text-muted">
          Mais {later} {later === 1 ? "meta" : "metas"} depois destas.
        </p>
      )}
    </div>
  );
}

/** A conta que pesa mais da metade da meta, e o que mudaria sem ela. */
export function BiggestBillNote({ insight }: { insight: BiggestBillInsight }) {
  const { name, share, targetWithout, timeWithout, timeFull } = insight;
  const full = timeFull.kind === "months" ? formatDuration(timeFull.months) : null;
  return (
    <div className="flex gap-3 rounded-2xl bg-sunken px-[18px] py-4 text-[14px] leading-snug text-muted">
      <Lightbulb className="mt-0.5 h-[18px] w-[18px] flex-none text-good" aria-hidden />
      <span>
        <strong className="font-semibold text-ink">
          {name} é {percentFormat.format(share * 100)}% da meta.
        </strong>{" "}
        {timeWithout.kind === "reached"
          ? `Sem ela, o patrimônio de hoje já paga o resto (meta de ${formatCurrencyBRL(targetWithout)}).`
          : `Sem ela, viver de renda pede ${formatCurrencyBRL(targetWithout)}: ${formatSpan(timeWithout)} no ritmo de hoje${full !== null ? `, não ${full}` : ""}.`}
      </span>
    </div>
  );
}
