"use client";

import { CheckCheck } from "lucide-react";
import { toast } from "sonner";

import { setAllPaidAction } from "@/actions/expense.actions";
import { Button } from "@/components/ui/button";
import { isHouseShare } from "@/services/house-share.service";
import type { Occurrence } from "@/types/expense";
import type { MonthKey } from "@/types/month";

import { showRemovalToast } from "./removal-toast";

interface MarkAllPaidProps {
  month: MonthKey;
  occurrences: Occurrence[];
}

/** Marca de uma vez as contas do mês que faltam. A parte da casa fica de fora: ela se marca na página da casa. */
export function MarkAllPaid({ month, occurrences }: MarkAllPaidProps) {
  const pendingIds = occurrences
    .filter((occurrence) => !occurrence.paid && !isHouseShare(occurrence.expense))
    .map((occurrence) => occurrence.expense.id);
  if (pendingIds.length === 0) return null;

  async function handleClick() {
    const result = await setAllPaidAction(pendingIds, month, true);
    if (result.error) {
      toast.error(result.error);
      return;
    }

    // Desfaz só as marcadas agora: as que já estavam pagas continuam pagas.
    showRemovalToast(
      pendingIds.length === 1 ? "1 conta marcada como paga." : `${pendingIds.length} contas marcadas como pagas.`,
      pendingIds,
      (ids) => setAllPaidAction(ids, month, false)
    );
  }

  return (
    <Button variant="outline" onClick={handleClick}>
      <CheckCheck className="h-[18px] w-[18px]" aria-hidden /> Marcar tudo como pago
    </Button>
  );
}
