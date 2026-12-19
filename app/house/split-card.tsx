"use client";

import { memo } from "react";
import { Check, Info } from "lucide-react";
import { toast } from "sonner";

import { togglePaidAction } from "@/actions/house.actions";
import { BigMoney } from "@/components/ui/big-money";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { monthName } from "@/lib/month";
import { cn, formatCurrencyBRL, round2 } from "@/lib/utils";
import type { HouseMonth } from "@/services/house-summary.service";
import type { MonthKey } from "@/types/month";

import { PERSON_COLORS } from "./category";

interface SplitCardProps {
  month: MonthKey;
  summary: HouseMonth;
  people: [string, string];
  paid: number[] | undefined;
  isOpen: boolean;
  className?: string;
}

/** "Cada um paga": o que a casa custa, o que as entradas abatem e a metade de cada pessoa. */
export const SplitCard = memo(function SplitCard({ month, summary, people, paid, isOpen, className }: SplitCardProps) {
  const { total, incomeTotal, net, share } = summary;
  const covered = Math.min(incomeTotal, total);
  const parts = [
    { key: "income", label: "Entradas", value: covered, dot: "bg-slice-4" },
    { key: "a", label: people[0], value: round2(net / 2), dot: PERSON_COLORS[0] },
    { key: "b", label: people[1], value: round2(net / 2), dot: PERSON_COLORS[1] },
  ];

  async function toggle(person: 0 | 1) {
    const result = await togglePaidAction(month, person);
    if (result.error) toast.error(result.error);
  }

  return (
    <Card className={cn("hero-surface relative flex flex-col gap-6 overflow-hidden sm:p-8", className)}>
      <div className="flex min-w-0 flex-col gap-3">
        <h2 className="eyebrow">Cada um paga em {monthName(month)}</h2>
        <p className="display text-[clamp(48px,12vw,84px)] leading-none text-ink">
          <BigMoney value={share} />
        </p>
        <p className="max-w-[470px] text-[15px] leading-relaxed text-muted">
          {total === 0 ? (
            "Ainda não há contas neste mês. Adicione a primeira em Contas da casa."
          ) : (
            <>
              A casa custa <strong className="money text-ink">{formatCurrencyBRL(total)}</strong>.
              {incomeTotal > 0 && (
                <>
                  {" "}
                  As entradas pagam <strong className="money text-ink">{formatCurrencyBRL(incomeTotal)}</strong> e o
                  resto, <strong className="money text-ink">{formatCurrencyBRL(net)}</strong>, fica meio a meio.
                </>
              )}
              {incomeTotal === 0 && " Fica meio a meio."}
            </>
          )}
        </p>
      </div>

      <ul aria-label="Quem já pagou" className="flex flex-wrap gap-2.5">
        {([0, 1] as const).map((person) => {
          const isPaid = paid?.includes(person) ?? false;
          return (
            <li key={person} className="flex min-w-[240px] max-w-[320px] flex-1 items-center gap-3 rounded-[16px] border border-line bg-surface/70 px-3.5 py-3">
              <span
                aria-hidden
                className={cn("flex h-9 w-9 flex-none items-center justify-center rounded-full text-[14px] font-extrabold text-on-lime", PERSON_COLORS[person])}
              >
                {people[person].charAt(0).toUpperCase()}
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-[14px] font-semibold text-ink">{people[person]}</span>
                <span className="money text-[13px] text-muted">{formatCurrencyBRL(share)}</span>
              </span>
              <Button
                variant={isPaid ? "primary" : "outline"}
                size="sm"
                aria-pressed={isPaid}
                onClick={() => void toggle(person)}
                disabled={share === 0}
              >
                {isPaid && <Check className="h-4 w-4" aria-hidden />}
                {isPaid ? "Pago" : "Marcar pago"}
              </Button>
            </li>
          );
        })}
      </ul>

      {/* O card acompanha a altura do vizinho: a barra e o aviso descem para o pé do card. */}
      <div className="mt-auto flex flex-col gap-6">
        {total > 0 && (
          <div className="flex flex-col gap-3">
            <p className="flex justify-between text-[13px]">
              <span className="font-semibold text-ink">Quem paga a casa</span>
              <span className="money text-muted">{formatCurrencyBRL(total)}</span>
            </p>
            <div aria-hidden className="flex h-4 gap-1 overflow-hidden rounded-full">
              {parts
                .filter((part) => part.value > 0)
                .map((part) => (
                  <span key={part.key} className={cn("basis-0 rounded-[4px] motion-size", part.dot)} style={{ flexGrow: part.value }} />
                ))}
            </div>
            <ul className="grid grid-cols-3 gap-3">
              {parts.map((part) => (
                <li key={part.key} className="flex min-w-0 flex-col gap-0.5">
                  <span className="flex items-center gap-2 text-[13px] text-muted">
                    <span aria-hidden className={cn("h-2.5 w-2.5 flex-none rounded-[3px]", part.dot)} />
                    {part.label}
                  </span>
                  <strong className="money text-[16px] text-ink">{formatCurrencyBRL(part.value)}</strong>
                  <span className="text-[12px] text-faint">{Math.round((part.value / total) * 100)}%</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {isOpen && (
          <p className="flex items-start gap-2 text-[13px] text-faint">
            <Info className="mt-0.5 h-4 w-4 flex-none" aria-hidden />
            Valor parcial: cada compra no cartão da casa até o fechamento muda a parte de cada um.
          </p>
        )}
      </div>
    </Card>
  );
});
