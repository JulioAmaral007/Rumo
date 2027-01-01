"use client";

import { memo } from "react";
import { Check } from "lucide-react";
import { toast } from "sonner";

import { togglePaidAction } from "@/actions/house.actions";
import { cn } from "@/lib/utils";
import type { HouseSettings } from "@/types/house";
import type { MonthKey } from "@/types/month";

import { PERSON_COLORS } from "./category";

interface PaidPeopleProps {
  month: MonthKey;
  people: HouseSettings["people"];
  paid: number[] | undefined;
  /** Sem nada a dividir no mês, não há o que marcar. */
  isDisabled: boolean;
  className?: string;
}

/** Quem já pagou a sua metade do mês: um toque marca ou desmarca. */
export const PaidPeople = memo(function PaidPeople({ month, people, paid, isDisabled, className }: PaidPeopleProps) {
  async function toggle(person: 0 | 1) {
    const result = await togglePaidAction(month, person);
    if (result.error) toast.error(result.error);
  }

  return (
    <div role="group" aria-label="Quem já pagou" className={cn("flex gap-1 rounded-[24px] bg-surface p-2 shadow-float", className)}>
      {([0, 1] as const).map((person) => {
        const isPaid = paid?.includes(person) ?? false;
        return (
          <button
            key={person}
            type="button"
            aria-pressed={isPaid}
            aria-label={`${isPaid ? "Pago" : "Marcar pago"}: ${people[person]}`}
            onClick={() => void toggle(person)}
            disabled={isDisabled}
            className="flex min-h-14 min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-[18px] px-1.5 text-left sm:gap-2.5 sm:px-2 transition-colors hover:bg-sunken disabled:cursor-default disabled:hover:bg-transparent"
          >
            <span
              aria-hidden
              className={cn(
                "flex h-10 w-10 flex-none items-center justify-center rounded-full text-[16px] font-bold text-on-lime",
                PERSON_COLORS[person]
              )}
            >
              {people[person].charAt(0).toUpperCase()}
            </span>
            <span className="flex min-w-0 flex-1 flex-col leading-tight">
              <span className="text-[15px] font-bold break-words text-ink">{people[person]}</span>
              <span className="text-[13px] text-muted sm:whitespace-nowrap">{isPaid ? "Já pagou" : "Falta pagar"}</span>
            </span>
            <span
              aria-hidden
              className={cn(
                "flex h-[30px] sm:ml-1 w-[30px] flex-none items-center justify-center rounded-[10px] transition-colors",
                isPaid ? "bg-lime text-on-lime" : "bg-raised text-ink/35"
              )}
            >
              <Check className="h-4 w-4" strokeWidth={3} />
            </span>
          </button>
        );
      })}
    </div>
  );
});
