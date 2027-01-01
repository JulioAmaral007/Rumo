import { House } from "lucide-react";
import { toast } from "sonner";

import { setPaidAction } from "@/actions/expense.actions";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import type { Occurrence } from "@/types/expense";

import { IconCheck } from "./icon-check";
import { AMOUNT_COLUMN_CLASS } from "./row-actions";

interface HouseShareRowProps {
  occurrence: Occurrence;
  /** De onde vem o valor: fatura fechada, aberta ou estimativa. */
  note: string | null;
  /** Sem acesso de escrita à casa, a linha só mostra o que está marcado lá. */
  canPay: boolean;
}

/** A parte da casa, lida da conta dela: o valor não se edita aqui, e marcar como paga é o "Já pagou" da página da casa. */
export function HouseShareRow({ occurrence, note, canPay }: HouseShareRowProps) {
  const { expense, month, amount, paid } = occurrence;

  async function handleTogglePaid() {
    const result = await setPaidAction([expense.id], month, !paid);
    if (result.error) toast.error(result.error);
  }

  return (
    <li className="animate-fade border-t border-line">
      <div className="flex min-h-11 items-center gap-3 py-1.5">
        <span className="flex w-[26px] flex-none justify-center">
          {canPay ? (
            <IconCheck icon={House} checked={paid} onClick={handleTogglePaid} aria-label={`${expense.name}: paga`} />
          ) : (
            <House className="h-[18px] w-[18px] text-muted" aria-hidden />
          )}
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className={cn("text-[15px] font-medium break-words", paid ? "text-faint" : "text-ink")}>{expense.name}</span>
          <span className="text-[13px] text-muted">{paid ? "Paga, marcada também na casa" : note}</span>
        </span>
        <span
          className={cn(
            "money text-[15px] font-semibold",
            AMOUNT_COLUMN_CLASS,
            paid ? "text-faint" : "text-ink"
          )}
        >
          {formatCurrencyBRL(amount)}
        </span>
      </div>
    </li>
  );
}
