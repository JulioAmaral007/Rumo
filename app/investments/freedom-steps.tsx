import { useState } from "react";
import { Check } from "lucide-react";

import { cn, formatCurrencyBRL } from "@/lib/utils";
import type { FreedomStep } from "@/services/financial-freedom.service";
import type { MonthKey } from "@/types/month";

import { formatWholeReais } from "./asset-format";
import { describeArrival } from "./freedom-time";

/** Quantas contas aparecem antes do "Ver todas". */
const VISIBLE_STEPS = 8;

interface FreedomStepsProps {
  steps: readonly FreedomStep[];
  month: MonthKey;
  /** A conta que sozinha pesa mais da metade da meta; `null` sem nenhuma. */
  heaviestId: string | null;
}

/** As paradas da estrada em texto, da menor conta à maior: cada uma soma às anteriores. */
export function FreedomSteps({ steps, month, heaviestId }: FreedomStepsProps) {
  const [showAll, setShowAll] = useState(false);
  const billCount = steps.filter((step) => !step.isGoal).length;
  // Recolhida, a última fica: é ela que diz quando a renda chega ao fim.
  const isFolded = !showAll && steps.length > VISIBLE_STEPS;
  const visible = isFolded ? [...steps.slice(0, VISIBLE_STEPS - 1), ...steps.slice(-1)] : steps;
  return (
    <div className="flex flex-col items-start gap-2">
      <ol className="grid w-full grid-cols-2 gap-x-5 gap-y-6 @xl:grid-cols-4 @5xl:grid-cols-[repeat(auto-fit,minmax(8.5rem,1fr))]">
        {visible.map((step) => {
          const { main, detail } = describeArrival(step.time, month);
          return (
            <li key={step.id} className="flex min-w-0 flex-col">
              <span className="text-[15px] font-semibold break-words text-ink">{step.name}</span>
              <span className="money text-[13px] text-muted">{formatCurrencyBRL(step.monthly)}</span>
              <strong
                className={cn(
                  "mt-1.5 flex items-center gap-1.5 text-[clamp(19px,5.2vw,23px)] leading-[1.2] font-bold tracking-[-0.035em]",
                  step.id === heaviestId ? "text-bad" : step.isReached ? "text-good" : "text-ink"
                )}
              >
                {step.isReached && <Check className="h-4 w-4 flex-none" strokeWidth={2.8} aria-hidden />}
                {main}
              </strong>
              {detail && <span className="text-[13px] text-muted">{detail}</span>}
              <span className="money text-[13px] text-muted">com {formatWholeReais(step.target)}</span>
            </li>
          );
        })}
      </ol>
      {steps.length > VISIBLE_STEPS && (
        <button
          type="button"
          onClick={() => setShowAll((value) => !value)}
          className="min-h-11 cursor-pointer text-[13px] font-semibold text-ink underline underline-offset-4"
        >
          {showAll ? "Ver menos" : `Ver todas as ${billCount} contas`}
        </button>
      )}
    </div>
  );
}
