"use client";

import { memo } from "react";
import { PiggyBank, Plus } from "lucide-react";

import { Card } from "@/components/ui/card";
import { monthName } from "@/lib/month";
import { cn, formatCurrencyBRL, round2 } from "@/lib/utils";
import type { BoxView } from "@/services/house-summary.service";
import type { MonthKey } from "@/types/month";

const MONTHS_IN_A_YEAR = 12;

interface BoxesCardProps {
  month: MonthKey;
  boxes: BoxView[];
  saved: number;
  onNew: () => void;
  onEdit: (id: string) => void;
  onSave: () => void;
  className?: string;
}

function describe({ box, balance, coveredMonths, coveredName }: BoxView): string {
  if (coveredMonths !== null) {
    const months = coveredMonths.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
    return `Paga ${months} ${coveredMonths === 1 ? "mês" : "meses"} de ${coveredName} se precisar.`;
  }
  if (box.target !== null) {
    const missing = round2(box.target - balance);
    return missing > 0
      ? `Faltam ${formatCurrencyBRL(missing)} para a meta de ${formatCurrencyBRL(box.target)}.`
      : `Meta de ${formatCurrencyBRL(box.target)} alcançada.`;
  }
  if (coveredName !== null) return `Para pagar ${coveredName}, que está sem valor neste mês.`;
  return "Sem meta definida.";
}

/** As caixinhas: o que está guardado para cada finalidade. */
export const BoxesCard = memo(function BoxesCard({ month, boxes, saved, onNew, onEdit, onSave, className }: BoxesCardProps) {
  const total = round2(boxes.reduce((sum, item) => sum + item.balance, 0));

  return (
    <Card className={cn("flex flex-col gap-4", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2.5 text-[20px] font-semibold text-ink">
          <PiggyBank className="h-5 w-5" strokeWidth={1.8} aria-hidden />
          Caixinhas
        </h2>
        <span className="money text-[13px] text-muted">{formatCurrencyBRL(total)} guardados</span>
      </div>

      {boxes.length === 0 && (
        <p className="text-[14px] text-muted">Crie uma caixinha para separar o dinheiro de saúde, IPVA ou Natal.</p>
      )}

      <ul className="flex flex-col gap-3">
        {boxes.map((item) => {
          const fraction =
            item.coveredMonths !== null
              ? item.coveredMonths / MONTHS_IN_A_YEAR
              : item.box.target !== null
                ? item.balance / item.box.target
                : null;
          return (
            <li key={item.box.id}>
              <button
                type="button"
                onClick={() => onEdit(item.box.id)}
                className="flex w-full cursor-pointer flex-col gap-1.5 rounded-[18px] bg-sunken p-4 text-left ring-1 ring-inset ring-line transition-colors hover:bg-raised"
              >
                <span className="flex w-full flex-wrap items-baseline justify-between gap-x-3">
                  <span className="text-[15px] font-semibold text-ink">{item.box.name}</span>
                  <strong className="money text-[22px] text-ink">{formatCurrencyBRL(item.balance)}</strong>
                </span>
                <span className="text-[13px] text-muted">{describe(item)}</span>
                {fraction !== null && (
                  <span aria-hidden className="mt-1 h-2 w-full overflow-hidden rounded-full bg-raised">
                    <span
                      className="block h-full rounded-full bg-lime motion-size"
                      style={{ width: `${Math.min(Math.max(fraction, 0), 1) * 100}%` }}
                    />
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>

      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3.5">
        <p className="text-[13px] text-muted">
          Guardado em {monthName(month)}: <strong className="money text-ink">{formatCurrencyBRL(saved)}</strong>
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onNew}
            className="flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border border-line px-4 text-[13px] font-semibold text-ink hover:bg-raised"
          >
            <Plus className="h-4 w-4" aria-hidden /> Caixinha
          </button>
          {boxes.length > 0 && (
            <button
              type="button"
              onClick={onSave}
              className="min-h-11 cursor-pointer rounded-full bg-lime px-4 text-[13px] font-bold text-on-lime"
            >
              Guardar
            </button>
          )}
        </div>
      </div>
    </Card>
  );
});
