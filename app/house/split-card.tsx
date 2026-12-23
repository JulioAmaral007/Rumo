"use client";

import { memo } from "react";
import { ArrowDownRight, ArrowUpRight, Check, Equal, Users } from "lucide-react";
import { toast } from "sonner";

import { togglePaidAction } from "@/actions/house.actions";
import { BigMoney } from "@/components/ui/big-money";
import { Card } from "@/components/ui/card";
import { monthName, shiftMonth } from "@/lib/month";
import { cn, formatCurrencyBRL, round2 } from "@/lib/utils";
import type { HouseMonth } from "@/services/house-summary.service";
import type { MonthKey } from "@/types/month";

import { PERSON_COLORS } from "./category";
import { SplitBars, type SplitPart } from "./split-bars";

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
        "flex items-center gap-1.5 self-start rounded-full px-3 py-1.5 text-[12.5px] font-semibold",
        difference > 0 ? "bg-bad-soft text-bad" : difference < 0 ? "bg-lime-soft text-good" : "bg-raised text-muted"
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

function Figure({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-[13px] text-muted">{label}</span>
      <span className="money text-[19px] font-bold text-ink">{formatCurrencyBRL(value)}</span>
    </div>
  );
}

interface SplitCardProps {
  month: MonthKey;
  summary: HouseMonth;
  /** A parte de cada um no mês anterior; `null` quando ele não teve contas. */
  previousShare: number | null;
  people: [string, string];
  paid: number[] | undefined;
  isOpen: boolean;
  className?: string;
}

/** "Cada um paga": a metade de cada pessoa, para onde o dinheiro vai, quem paga e quem já pagou. */
export const SplitCard = memo(function SplitCard({
  month,
  summary,
  previousShare,
  people,
  paid,
  isOpen,
  className,
}: SplitCardProps) {
  const { expenses, incomes, invoice, saved, total, incomeTotal, share } = summary;
  const toParts = (lines: HouseMonth["expenses"]): SplitPart[] =>
    lines.map((line) => ({ key: line.bill.id, label: line.bill.name, value: line.value ?? 0 }));
  const costs = [
    { key: "invoice", label: "Cartão da casa", value: invoice },
    ...toParts(expenses),
    { key: "boxes", label: "Caixinhas", value: saved },
  ]
    .filter((part) => part.value > 0)
    .sort((a, b) => b.value - a.value);
  const incomeParts = toParts(incomes).filter((part) => part.value > 0);
  const incomeLabel = incomeParts.length === 1 ? `${incomeParts[0]?.label} paga` : "As entradas pagam";

  async function toggle(person: 0 | 1) {
    const result = await togglePaidAction(month, person);
    if (result.error) toast.error(result.error);
  }

  return (
    <Card className={cn("@container flex flex-col gap-5", className)}>
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
        <div className="flex min-w-0 flex-col gap-2.5">
          <h2 className="flex items-center gap-2.5 text-[15px] font-medium text-muted">
            <Users className="h-5 w-5 flex-none" strokeWidth={2} aria-hidden />
            Cada um paga em {monthName(month)}
          </h2>
          <p className="text-[clamp(45px,11.2vw,72px)] leading-[0.9] font-bold tracking-[-0.055em] text-ink">
            <BigMoney value={share} />
          </p>
          {previousShare !== null && total > 0 && (
            <PreviousMonthPill share={share} previousShare={previousShare} previousMonth={shiftMonth(month, -1)} isOpen={isOpen} />
          )}
        </div>
        <div className="flex flex-wrap gap-x-8 gap-y-3">
          <Figure label="A casa custa" value={total} />
          {incomeTotal > 0 && <Figure label={incomeLabel} value={incomeTotal} />}
        </div>
      </div>

      {total === 0 ? (
        <p className="flex-1 text-[14px] text-muted">Ainda não há contas neste mês. Adicione a primeira em Contas da casa.</p>
      ) : (
        <div className="flex flex-1 flex-col gap-4">
          <h3 className="text-[19px] leading-[1.15] font-bold tracking-[-0.03em] text-ink sm:text-[22px]">
            Para onde vai e quem paga
          </h3>
          <SplitBars costs={costs} incomes={incomeParts} people={people} share={share} />
        </div>
      )}

      <ul aria-label="Quem já pagou" className="grid grid-cols-1 gap-3 @xl:grid-cols-2">
        {([0, 1] as const).map((person) => {
          const isPaid = paid?.includes(person) ?? false;
          return (
            <li key={person} className="flex min-w-0 items-center gap-3.5 rounded-[20px] bg-sunken px-4 py-3.5">
              <span
                aria-hidden
                className={cn(
                  "flex h-11 w-11 flex-none items-center justify-center rounded-full text-[16px] font-bold text-on-lime",
                  PERSON_COLORS[person]
                )}
              >
                {people[person].charAt(0).toUpperCase()}
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-[15px] font-bold text-ink">{people[person]}</span>
                <span className="text-[13px] text-muted">{isPaid ? "Já pagou" : "Falta pagar"}</span>
              </span>
              <button
                type="button"
                aria-pressed={isPaid}
                aria-label={`${isPaid ? "Pago" : "Marcar pago"}: ${people[person]}`}
                onClick={() => void toggle(person)}
                disabled={share === 0}
                className={cn(
                  "flex min-h-11 flex-none cursor-pointer items-center gap-1.5 rounded-full px-[18px] text-[14px] font-semibold transition-[background-color,filter] disabled:pointer-events-none disabled:opacity-50",
                  isPaid ? "bg-lime text-on-lime" : "bg-raised text-ink hover:brightness-95"
                )}
              >
                {isPaid && <Check className="h-4 w-4" aria-hidden />}
                {isPaid ? "Pago" : "Marcar pago"}
              </button>
            </li>
          );
        })}
      </ul>
    </Card>
  );
});
