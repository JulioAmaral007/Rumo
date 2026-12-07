"use client";

import { useState } from "react";

import { Sheet } from "@/components/ui/sheet";
import { monthShortLabel } from "@/lib/month";
import { formatCurrencyBRL } from "@/lib/utils";
import type { PortfolioSummary, Position } from "@/types/investment";
import type { MonthKey } from "@/types/month";

import { InvestmentForm } from "./lazy-forms";

function ReserveRow({ position, month }: { position: Position; month: MonthKey }) {
  const [isEditing, setIsEditing] = useState(false);

  return (
    <li className="border-t border-line">
      <button
        type="button"
        onClick={() => setIsEditing(true)}
        title="Ver e editar"
        className="flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-[14px] px-2 py-2.5 text-left transition-colors hover:bg-sunken"
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-medium text-ink">{position.investment.name}</span>
          <span className="block text-[12px] text-good">+{formatCurrencyBRL(position.monthYield)} no mês</span>
        </span>
        <span className="money flex-none text-[15px] font-semibold text-ink">
          {formatCurrencyBRL(position.balance)}
        </span>
        <span className="sr-only">, ver e editar</span>
      </button>
      {isEditing && (
        <Sheet title="Editar valor" onClose={() => setIsEditing(false)}>
          <InvestmentForm key={month} month={month} position={position} onClose={() => setIsEditing(false)} />
        </Sheet>
      )}
    </li>
  );
}

/**
 * A classe "Reserva de emergência" do card de ativos: o dinheiro guardado a CDI do mês do calendário, com o que cada
 * valor rende nele. Um valor novo entra pelo "Novo ativo" (categoria Reserva).
 */
export function ReserveGroup({ reserve }: { reserve: PortfolioSummary }) {
  const { month, positions, firstMonth, total } = reserve;
  if (firstMonth === null) return null;

  return (
    <section className="mt-5 first:mt-0">
      <h3 className="flex items-center gap-2.5 px-2 pb-2">
        <span className="h-2.5 w-2.5 flex-none rounded-[3px] bg-slice-rest" aria-hidden />
        <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-muted">Reserva de emergência</span>
        <span className="money flex-none text-[13px] font-semibold text-ink">{formatCurrencyBRL(total)}</span>
      </h3>
      {positions.length === 0 ? (
        <p className="border-t border-line px-2 pt-3 text-[13px] text-muted">
          O primeiro valor entra em {monthShortLabel(firstMonth)}.
        </p>
      ) : (
        <ul>
          {positions.map((position) => (
            <ReserveRow key={position.investment.id} position={position} month={month} />
          ))}
        </ul>
      )}
    </section>
  );
}
