"use client";

import { CheckCheck } from "lucide-react";
import { toast } from "sonner";

import { setPaidAction } from "@/actions/expense.actions";
import { Button } from "@/components/ui/button";
import { isHouseShare } from "@/services/house-share.service";
import type { Occurrence } from "@/types/expense";
import type { MonthKey } from "@/types/month";

import { describeDeposit } from "./describe-deposit";
import { showRemovalToast } from "./removal-toast";

interface MarkAllPaidProps {
  month: MonthKey;
  occurrences: Occurrence[];
  /** A parte da casa também pode ser marcada daqui. */
  canPayHouse: boolean;
}

/** Marca de uma vez as contas do mês que faltam, com a parte da casa e o depósito na reserva. */
export function MarkAllPaid({ month, occurrences, canPayHouse }: MarkAllPaidProps) {
  const pendingIds = occurrences
    .filter((occurrence) => !occurrence.paid && (canPayHouse || !isHouseShare(occurrence.expense)))
    .map((occurrence) => occurrence.expense.id);
  if (pendingIds.length === 0) return null;

  async function handleClick() {
    const result = await setPaidAction(pendingIds, month, true);
    if (result.error) {
      toast.error(result.error);
      return;
    }

    const marked =
      pendingIds.length === 1 ? "1 conta marcada como paga." : `${pendingIds.length} contas marcadas como pagas.`;
    // Desfaz só as marcadas agora: as que já estavam pagas continuam pagas.
    showRemovalToast(
      result.deposited ? `${marked} ${describeDeposit(result.deposited)}` : marked,
      pendingIds,
      (ids) => setPaidAction(ids, month, false)
    );
  }

  return (
    <Button variant="outline" onClick={handleClick}>
      <CheckCheck className="h-[18px] w-[18px]" aria-hidden /> Marcar tudo como pago
    </Button>
  );
}
