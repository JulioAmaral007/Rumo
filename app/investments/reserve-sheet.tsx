"use client";

import { useState } from "react";
import { ChevronRight } from "lucide-react";

import { Sheet } from "@/components/ui/sheet";
import { formatCurrencyBRL } from "@/lib/utils";
import type { PortfolioSummary } from "@/types/investment";

import { InvestmentForm } from "./lazy-forms";

/** Editar a reserva, a partir do bloco dela no mapa: um valor só abre direto; havendo mais, escolhe-se qual. */
export function ReserveSheet({ reserve, onClose }: { reserve: PortfolioSummary; onClose: () => void }) {
  const { month, positions } = reserve;
  const [editingId, setEditingId] = useState<string | null>(positions.length === 1 ? positions[0].investment.id : null);
  const editing = positions.find((position) => position.investment.id === editingId);

  if (editing) {
    return (
      <Sheet
        variant="modal"
        title="Editar valor"
        subtitle="Vale do mês escolhido em diante; os meses anteriores não mudam"
        onClose={onClose}
      >
        <InvestmentForm key={month} month={month} position={editing} onClose={onClose} />
      </Sheet>
    );
  }

  return (
    <Sheet variant="modal" title="Reserva de emergência" subtitle="Toque num valor para editar" onClose={onClose}>
      <ul className="flex flex-col">
        {positions.map((position) => (
          <li key={position.investment.id} className="border-t border-line first:border-t-0">
            <button
              type="button"
              onClick={() => setEditingId(position.investment.id)}
              className="flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-[14px] px-2 py-2.5 text-left transition-colors hover:bg-sunken"
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-semibold text-ink">{position.investment.name}</span>
                <span className="money block text-[12.5px] text-good">+{formatCurrencyBRL(position.monthYield)} no mês</span>
              </span>
              <span className="money flex-none text-[14px] font-semibold text-ink">{formatCurrencyBRL(position.balance)}</span>
              <ChevronRight className="h-4 w-4 flex-none text-muted" aria-hidden />
              <span className="sr-only">, ver e editar</span>
            </button>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}
