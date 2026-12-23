"use client";

import { useState } from "react";
import { ReceiptText, Unlink } from "lucide-react";
import { toast } from "sonner";

import { deleteReceiptAction } from "@/actions/house.actions";
import { Button } from "@/components/ui/button";
import { confirmAction } from "@/components/ui/confirm-dialog";
import { dayLabel } from "@/lib/month";
import { formatCurrencyBRL } from "@/lib/utils";
import type { HouseReceipt } from "@/types/house";

import { ReceiptItems } from "./receipt-items";

interface PurchaseReceiptProps {
  receipt: HouseReceipt;
}

/**
 * A nota fiscal ligada à compra, na janela de editar: os itens e "Desligar nota", para quando a nota foi ligada à
 * compra errada. Desligar tira só a nota; a compra fica na fatura como está.
 */
export function PurchaseReceipt({ receipt }: PurchaseReceiptProps) {
  const [isRemoving, setIsRemoving] = useState(false);
  const count = receipt.items.length;

  async function unlink() {
    const confirmed = await confirmAction({
      title: "Desligar a nota desta compra?",
      description:
        "A compra continua na fatura, com o valor de agora. Os itens da nota saem das métricas do mercado; para tê-los de volta, escaneie a nota de novo.",
      confirmLabel: "Desligar",
      tone: "danger",
    });
    if (!confirmed) return;
    setIsRemoving(true);
    const result = await deleteReceiptAction(receipt.id);
    setIsRemoving(false);
    if (result.error) toast.error(result.error);
    else toast.success("Nota desligada. A compra continua na fatura.");
  }

  return (
    <section aria-labelledby="purchase-receipt-title" className="mt-5 flex flex-col gap-3 border-t border-line pt-5">
      <div className="min-w-0">
        <h3 id="purchase-receipt-title" className="flex items-center gap-2 text-[14px] font-semibold text-ink">
          <ReceiptText className="h-4 w-4 flex-none" strokeWidth={1.8} aria-hidden />
          Nota fiscal
        </h3>
        <p className="text-[12.5px] text-muted">
          {receipt.storeName} · {dayLabel(receipt.date)} · {count} {count === 1 ? "item" : "itens"} ·{" "}
          <span className="money">{formatCurrencyBRL(receipt.total)}</span>
        </p>
      </div>

      <ReceiptItems items={receipt.items} />

      <Button variant="outline" onClick={() => void unlink()} disabled={isRemoving} className="self-start">
        <Unlink className="h-4 w-4" aria-hidden />
        Desligar nota
      </Button>
    </section>
  );
}
