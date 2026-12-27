import { Check, House } from "lucide-react";

import { cn, formatCurrencyBRL } from "@/lib/utils";
import type { Occurrence } from "@/types/expense";

interface HouseShareRowProps {
  occurrence: Occurrence;
  /** De onde vem o valor: fatura fechada, aberta ou estimativa. */
  note: string | null;
}

/** A parte da casa, lida da conta dela: não se edita nem se marca aqui, e por isso não tem botões. */
export function HouseShareRow({ occurrence, note }: HouseShareRowProps) {
  const { expense, amount, paid } = occurrence;
  const Icon = paid ? Check : House;

  return (
    <li className="animate-fade border-t border-line">
      <div className="flex min-h-11 items-center gap-3 py-1.5">
        <span className="flex w-[26px] flex-none justify-center">
          <Icon className="h-[18px] w-[18px] text-muted" aria-hidden />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className={cn("text-[15px] font-medium break-words", paid ? "text-faint" : "text-ink")}>{expense.name}</span>
          <span className="text-[13px] text-muted">{paid ? "Paga, marcada na casa" : note}</span>
        </span>
        {/* O recuo alinha o valor com os das outras contas, que têm os botões de editar e remover à direita. */}
        <span
          className={cn(
            "money flex-none text-[15px] font-semibold [@media(hover:hover)]:@md:mr-19",
            paid ? "text-faint" : "text-ink"
          )}
        >
          {formatCurrencyBRL(amount)}
        </span>
      </div>
    </li>
  );
}
