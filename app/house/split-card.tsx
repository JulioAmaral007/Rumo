"use client";

import { memo } from "react";
import { ArrowDownRight, ArrowUpRight, Check, Equal, Info } from "lucide-react";
import { toast } from "sonner";

import { togglePaidAction } from "@/actions/house.actions";
import { BigMoney } from "@/components/ui/big-money";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { monthName, shiftMonth } from "@/lib/month";
import { cn, formatCurrencyBRL, round2 } from "@/lib/utils";
import type { HouseMonth } from "@/services/house-summary.service";
import type { MonthKey } from "@/types/month";

import { PERSON_COLORS } from "./category";
import { HouseCostRuler } from "./house-cost-ruler";

interface PreviousMonthPillProps {
  share: number;
  previousShare: number;
  previousMonth: MonthKey;
  isOpen: boolean;
}

/** Quanto a parte de cada um mudou desde o mês anterior, com seta e sinal (a cor só reforça). */
function PreviousMonthPill({ share, previousShare, previousMonth, isOpen }: PreviousMonthPillProps) {
  const difference = round2(share - previousShare);
  const name = monthName(previousMonth);
  // Com a fatura aberta o mês ainda cresce: a comparação vale só até hoje.
  const suffix = isOpen ? ", até agora" : "";
  const Icon = difference > 0 ? ArrowUpRight : difference < 0 ? ArrowDownRight : Equal;

  return (
    <p
      className={cn(
        "mb-1.5 flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold",
        difference > 0 ? "bg-bad/15 text-bad" : difference < 0 ? "bg-lime-soft text-good" : "bg-raised text-muted"
      )}
    >
      <Icon className="h-4 w-4 flex-none" aria-hidden />
      {difference === 0 ? (
        `Igual a ${name}${suffix}`
      ) : (
        <span>
          <span className="money">{formatCurrencyBRL(Math.abs(difference))}</span> {difference > 0 ? "a mais" : "a menos"} que{" "}
          {name}
          {suffix}
        </span>
      )}
    </p>
  );
}

interface SplitCardProps {
  month: MonthKey;
  summary: HouseMonth;
  /** A parte de cada um no mês anterior; `null` quando ele não teve contas. */
  previousShare: number | null;
  /** Quantas compras a fatura do mês tem. */
  purchaseCount: number;
  people: [string, string];
  paid: number[] | undefined;
  isOpen: boolean;
  className?: string;
}

/** "Cada um paga": o que a casa custa, o que as entradas abatem e a metade de cada pessoa. */
export const SplitCard = memo(function SplitCard({
  month,
  summary,
  previousShare,
  purchaseCount,
  people,
  paid,
  isOpen,
  className,
}: SplitCardProps) {
  const { total, incomeTotal, net, share, invoice, saved } = summary;
  const billCount = summary.expenses.filter((line) => (line.value ?? 0) > 0).length;
  const bills = round2(total - invoice - saved);

  async function toggle(person: 0 | 1) {
    const result = await togglePaidAction(month, person);
    if (result.error) toast.error(result.error);
  }

  return (
    <Card className={cn("hero-surface @container relative flex flex-col gap-6 overflow-hidden sm:p-8", className)}>
      <div className="flex min-w-0 flex-col gap-3">
        <h2 className="eyebrow">Cada um paga em {monthName(month)}</h2>
        <div className="flex flex-wrap items-end gap-x-5 gap-y-3">
          <p className="display text-[clamp(48px,12vw,84px)] leading-none text-ink">
            <BigMoney value={share} />
          </p>
          {previousShare !== null && total > 0 && (
            <PreviousMonthPill share={share} previousShare={previousShare} previousMonth={shiftMonth(month, -1)} isOpen={isOpen} />
          )}
        </div>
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

      <HouseCostRuler bills={bills} billCount={billCount} invoice={invoice} purchaseCount={purchaseCount} />

      {/* As duas pessoas dividem a largura do card, em vez de deixar um vão à direita. */}
      <ul aria-label="Quem já pagou" className="grid grid-cols-1 gap-2.5 @lg:grid-cols-2">
        {([0, 1] as const).map((person) => {
          const isPaid = paid?.includes(person) ?? false;
          return (
            <li key={person} className="flex min-w-0 items-center gap-3 rounded-[16px] border border-line bg-surface/70 px-3.5 py-3">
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

      {/* Sem a barra "Quem paga a casa" (pedido do dono, 2026-12-20): as duas metades eram sempre iguais e os valores
          já estão na frase de cima. O card acompanha a altura do vizinho: o aviso desce para o pé. */}
      {isOpen && (
        <p className="mt-auto flex items-start gap-2 text-[13px] text-faint">
          <Info className="mt-0.5 h-4 w-4 flex-none" aria-hidden />
          Valor parcial: cada compra no cartão da casa até o fechamento muda a parte de cada um.
        </p>
      )}
    </Card>
  );
});
