"use client";

import { memo } from "react";
import { ArrowLeftRight, Lightbulb } from "lucide-react";

import { Card } from "@/components/ui/card";
import { monthName } from "@/lib/month";
import { capitalize, cn, formatCurrencyBRL } from "@/lib/utils";
import type { Comparison, MissingBill, MonthSnapshot } from "@/services/house-compare.service";
import type { MonthKey } from "@/types/month";

const money = (value: number) => formatCurrencyBRL(Math.abs(value));

interface ChangesCardProps {
  /** `null` sem dois meses para comparar. */
  previous: MonthSnapshot | null;
  current: MonthSnapshot | null;
  comparison: Comparison | null;
  month: MonthKey;
  isOpen: boolean;
  className?: string;
}

/** "Água (sem valor em dezembro)": o que ficou fora da comparação e por quê. */
function describeMissing(missing: MissingBill[]): string {
  return missing.map((bill) => `${bill.name} (sem valor em ${monthName(bill.month)})`).join(", ");
}

/** O que mudou do mês anterior para este: barras para a direita gastaram mais, para a esquerda, menos. */
export const ChangesCard = memo(function ChangesCard({ previous, current, comparison, month, isOpen, className }: ChangesCardProps) {
  const { changes, difference, missing } = comparison ?? { changes: [], difference: 0, missing: [] };
  const widest = Math.max(1, ...changes.map((change) => Math.abs(change.delta)));
  // O item que mais puxou na mesma direção do total.
  const main = difference > 0 ? changes[0] : changes.at(-1);
  const explains = main && difference !== 0 ? Math.round((main.delta / difference) * 100) : 0;

  return (
    <Card className={cn("flex flex-col gap-4", className)}>
      <div className="flex flex-col gap-1">
        <h3 className="flex items-center gap-2.5 text-[20px] font-semibold text-ink">
          <ArrowLeftRight className="h-5 w-5" strokeWidth={1.8} aria-hidden />
          O que mudou
        </h3>
        <p className="text-[13px] text-faint">
          {previous && current
            ? `${capitalize(monthName(current.month))} contra ${monthName(previous.month)}${isOpen ? ", até agora" : ""}`
            : `${capitalize(monthName(month))} contra o mês anterior`}
        </p>
      </div>

      {!previous || !current ? (
        <p className="py-10 text-center text-[13px] text-muted">
          A comparação aparece quando houver contas em dois meses seguidos.
        </p>
      ) : (
        <>
          <p className={cn("text-[13px]", difference > 0 ? "text-bad" : "text-good")}>
            <strong className="money text-[28px]">
              {difference > 0 ? "+" : difference < 0 ? "−" : ""}
              {money(difference)}
            </strong>{" "}
            {difference > 0 ? "a mais" : difference < 0 ? "a menos" : "de diferença"}
          </p>
          <p className="grid grid-cols-2 gap-2 pl-24 text-[11px] text-faint">
            <span className="text-right">← gastou menos</span>
            <span>gastou mais →</span>
          </p>
          <ul className="flex flex-col gap-2.5">
            {changes.map((change) => (
              <li key={change.id} className="flex items-center text-[13px]">
                <span className="w-24 flex-none truncate text-ink">{change.name}</span>
                <span className="grid flex-1 grid-cols-2">
                  <span className="flex min-h-4 items-center justify-end gap-1.5 border-r border-line">
                    {change.delta < 0 && (
                      <>
                        <span className="money text-[11px] font-semibold text-good">−{money(change.delta)}</span>
                        <span aria-hidden className="h-2 rounded-l-full bg-surplus motion-size" style={{ width: `${(-change.delta / widest) * 45}%` }} />
                      </>
                    )}
                  </span>
                  <span className="flex items-center gap-1.5">
                    {change.delta > 0 && (
                      <>
                        <span aria-hidden className="h-2 rounded-r-full bg-bad motion-size" style={{ width: `${(change.delta / widest) * 45}%` }} />
                        <span className="money text-[11px] font-semibold text-bad">+{money(change.delta)}</span>
                      </>
                    )}
                    {change.delta === 0 && <span className="pl-2 text-[11px] text-faint">igual</span>}
                  </span>
                </span>
              </li>
            ))}
          </ul>
          {missing.length > 0 && (
            <p className="text-[12px] leading-relaxed text-faint">Fora da comparação: {describeMissing(missing)}.</p>
          )}
          {main && explains > 0 && (
            <p className="mt-auto flex gap-3 rounded-[16px] bg-sunken px-4 py-3.5 text-[13px] leading-relaxed text-muted">
              <Lightbulb className="mt-0.5 h-4 w-4 flex-none text-good" aria-hidden />
              <span>
                <strong className="text-ink">{main.name}</strong> responde por {explains}%{" "}
                {difference > 0 ? "do aumento" : "da queda"}.
              </span>
            </p>
          )}
        </>
      )}
    </Card>
  );
});
