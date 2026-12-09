"use client";

import { ChevronDown, History, X } from "lucide-react";
import { toast } from "sonner";

import { removeOperationAction } from "@/actions/asset.actions";
import { Button } from "@/components/ui/button";
import { confirmAction } from "@/components/ui/confirm-dialog";
import { formatCurrencyBRL } from "@/lib/utils";
import type { Asset, Operation } from "@/types/asset";

import { formatQuantity } from "./asset-format";
import { shortDate } from "./position-summary";

/** Compras e vendas do ativo, fechadas por padrão: é consulta, e o formulário de lançar vem logo abaixo. */
export function OperationHistory({ asset }: { asset: Asset }) {
  async function remove(operation: Operation) {
    const kind = operation.type === "buy" ? "compra" : "venda";
    const confirmed = await confirmAction({
      title: `Apagar a ${kind}?`,
      description: `A ${kind} de ${shortDate(operation.date)} sai do histórico, e a quantidade e o preço médio do ativo são recalculados.`,
      confirmLabel: "Apagar",
      tone: "danger",
    });
    if (!confirmed) return;
    const result = await removeOperationAction(asset.id, operation.id);
    if (result.error) toast.error(result.error);
  }

  return (
    <details className="group rounded-[20px] ring-1 ring-inset ring-line">
      <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2.5 rounded-[20px] px-4 text-[14px] font-medium text-ink outline-none transition-colors hover:bg-raised focus-visible:ring-2 focus-visible:ring-ink [&::-webkit-details-marker]:hidden">
        <History className="h-4 w-4 flex-none text-muted" aria-hidden />
        Compras e vendas
        <span className="text-muted">· {asset.operations.length}</span>
        <ChevronDown className="ml-auto h-4 w-4 flex-none text-muted transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <ul className="px-4 pb-2">
        {[...asset.operations].reverse().map((operation) => (
          <li key={operation.id} className="flex items-center gap-3 border-t border-line py-1.5">
            <span className="min-w-0 flex-1">
              <span className="block text-[14px] font-medium text-ink">
                {operation.type === "buy" ? "Compra" : "Venda"} em {shortDate(operation.date)}
              </span>
              <span className="money block text-[12px] text-muted">
                {formatQuantity(operation.quantity)} × {formatCurrencyBRL(operation.price)}
              </span>
            </span>
            <span className="money flex-none text-[14px] font-semibold text-ink">
              {formatCurrencyBRL(operation.quantity * operation.price)}
            </span>
            {asset.operations.length > 1 && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => void remove(operation)}
                aria-label={`Apagar a operação de ${shortDate(operation.date)}`}
              >
                <X className="h-4 w-4" />
              </Button>
            )}
          </li>
        ))}
      </ul>
    </details>
  );
}
