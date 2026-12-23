"use client";

import { memo } from "react";
import { Plus, PiggyBank } from "lucide-react";

import { Card } from "@/components/ui/card";
import { CardTitle } from "@/components/ui/card-title";
import { monthName } from "@/lib/month";
import { cn, formatCurrencyBRL, round2 } from "@/lib/utils";
import type { BoxView } from "@/services/house-summary.service";
import type { MonthKey } from "@/types/month";

const MONTHS_IN_A_YEAR = 12;
const BLOCKS = Array.from({ length: MONTHS_IN_A_YEAR }, (_, index) => index);

/** Uma frase sobre a primeira caixinha com um destino claro; sem nenhuma, o total guardado. */
function describeTitle(boxes: BoxView[], total: number): string {
  if (boxes.length === 0) return "Nenhuma caixinha ainda";
  const covering = boxes.find((item) => item.coveredValue !== null);
  if (covering?.coveredValue) {
    const missing = round2(covering.coveredValue * MONTHS_IN_A_YEAR - covering.balance);
    return missing > 0
      ? `Faltam ${formatCurrencyBRL(missing)} para ${MONTHS_IN_A_YEAR} meses de ${covering.coveredName}`
      : `${MONTHS_IN_A_YEAR} meses de ${covering.coveredName} guardados`;
  }
  const goal = boxes.find((item) => item.box.target !== null && item.balance < item.box.target);
  if (goal?.box.target) {
    return `Faltam ${formatCurrencyBRL(round2(goal.box.target - goal.balance))} para a meta de ${goal.box.name}`;
  }
  return `${formatCurrencyBRL(total)} guardados`;
}

/** O que a caixinha cobre ou persegue, embaixo do saldo. */
function BoxProgress({ box, balance, coveredValue, coveredName }: BoxView) {
  if (coveredValue !== null) {
    const months = balance / coveredValue;
    return (
      <span className="flex flex-col gap-3">
        {/* Um bloco por mês da conta coberta: o último aceso aparece pela metade. */}
        <span aria-hidden className="flex gap-[5px]">
          {BLOCKS.map((index) => (
            <span key={index} className="h-10 flex-1 overflow-hidden rounded-[8px] bg-raised sm:h-12">
              <span
                className="motion-size block h-full bg-lime"
                style={{ width: `${Math.min(1, Math.max(0, months - index)) * 100}%` }}
              />
            </span>
          ))}
        </span>
        <span className="text-[13px] text-muted">
          Paga {months.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} {months === 1 ? "mês" : "meses"} de {coveredName}.
          Cada bloco é um mês, {formatCurrencyBRL(coveredValue)}.
        </span>
      </span>
    );
  }
  if (box.target !== null) {
    const missing = round2(box.target - balance);
    return (
      <span className="flex flex-col gap-2">
        <span aria-hidden className="h-3 overflow-hidden rounded-full bg-raised">
          <span
            className="motion-size block h-full rounded-full bg-lime"
            style={{ width: `${Math.min(1, Math.max(0, balance / box.target)) * 100}%` }}
          />
        </span>
        <span className="text-[13px] text-muted">
          {missing > 0
            ? `Faltam ${formatCurrencyBRL(missing)} para a meta de ${formatCurrencyBRL(box.target)}.`
            : `Meta de ${formatCurrencyBRL(box.target)} alcançada.`}
        </span>
      </span>
    );
  }
  return (
    <span className="text-[14px] text-muted">
      {coveredName !== null ? `Para pagar ${coveredName}, que está sem valor neste mês.` : "Ainda sem meta."}
    </span>
  );
}

interface BoxesCardProps {
  month: MonthKey;
  boxes: BoxView[];
  saved: number;
  onNew: () => void;
  onEdit: (id: string) => void;
  onSave: () => void;
  className?: string;
}

/** As caixinhas, no card escuro: o que está guardado para cada finalidade. Um toque na caixinha a edita. */
export const BoxesCard = memo(function BoxesCard({ month, boxes, saved, onNew, onEdit, onSave, className }: BoxesCardProps) {
  const total = round2(boxes.reduce((sum, item) => sum + item.balance, 0));

  return (
    <Card className={cn("deep-scope bg-deep text-on-deep", className)}>
      <div className="flex h-full flex-col gap-5">
        <CardTitle
          icon={PiggyBank}
          title={describeTitle(boxes, total)}
          subtitle={
            boxes.length === 0 ? (
              "Crie uma caixinha para separar o dinheiro de saúde, IPVA ou Natal."
            ) : (
              <>
                As caixinhas somam <span className="money">{formatCurrencyBRL(total)}</span>.
              </>
            )
          }
        />
        <ul>
          {boxes.map((item) => (
            <li key={item.box.id} className="border-t border-line first:border-t-0">
              <button
                type="button"
                onClick={() => onEdit(item.box.id)}
                aria-label={`Editar a caixinha ${item.box.name}, ${formatCurrencyBRL(item.balance)}`}
                className="-mx-2 flex w-[calc(100%+1rem)] cursor-pointer flex-col gap-3 rounded-[14px] px-2 py-4 text-left transition-colors hover:bg-surface"
              >
                <span className="flex w-full flex-wrap items-baseline justify-between gap-x-3">
                  <span className="text-[16px] font-bold text-ink">{item.box.name}</span>
                  <strong className="money text-[23px] leading-none text-ink sm:text-[26px]">{formatCurrencyBRL(item.balance)}</strong>
                </span>
                <BoxProgress {...item} />
              </button>
            </li>
          ))}
        </ul>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-3">
          <p className="text-[14px] text-muted">
            {saved > 0 ? (
              <>
                Guardado em {monthName(month)}: <span className="money font-semibold text-ink">{formatCurrencyBRL(saved)}</span>
              </>
            ) : (
              `Nada guardado em ${monthName(month)} ainda.`
            )}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onNew}
              className="flex min-h-[52px] cursor-pointer items-center gap-1.5 rounded-[18px] px-4 text-[14px] font-semibold text-ink ring-1 ring-line ring-inset hover:bg-surface"
            >
              <Plus className="h-4 w-4" aria-hidden /> Caixinha
            </button>
            {boxes.length > 0 && (
              <button
                type="button"
                onClick={onSave}
                className="min-h-[52px] cursor-pointer rounded-[18px] bg-lime px-6 text-[15px] font-bold text-on-lime hover:brightness-95"
              >
                Guardar
              </button>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
});
