"use client";

import { useId, useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";

import { Sheet } from "@/components/ui/sheet";
import { monthName, monthShortLabel } from "@/lib/month";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import type { PortfolioSummary, Position, YieldPoint } from "@/types/investment";

import { RESERVE_ICON } from "./asset-icons";
import { InvestmentForm } from "./lazy-forms";

/** Um dos valores guardados, na lista que a faixa abre: tocar edita. */
function ValueRow({ position, onEdit }: { position: Position; onEdit: () => void }) {
  return (
    <li className="border-t border-line">
      <button
        type="button"
        onClick={onEdit}
        title="Ver e editar"
        className="flex min-h-12 w-full cursor-pointer items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-raised"
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[14px] font-medium text-ink">{position.investment.name}</span>
          <span className="money block text-[12px] text-good">+{formatCurrencyBRL(position.monthYield)} no mês</span>
        </span>
        <span className="money flex-none text-[14px] font-semibold text-ink">{formatCurrencyBRL(position.balance)}</span>
        <ChevronRight className="h-4 w-4 flex-none text-muted" aria-hidden />
        <span className="sr-only">, ver e editar</span>
      </button>
    </li>
  );
}

/**
 * A "Reserva de emergência" do card de ativos: uma faixa só, com o total guardado a CDI no mês do calendário e o que ele
 * rende nele. Tocar edita o valor ou, havendo mais de um, abre a lista deles. Um valor novo entra pelo "Novo ativo"
 * (categoria Reserva). `projection` é o último dos próximos 12 meses: o rendimento somado até lá.
 */
export function ReserveGroup({ reserve, projection }: { reserve: PortfolioSummary; projection: YieldPoint | null }) {
  const [isOpen, setIsOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const listId = useId();
  const { month, positions, firstMonth, total, monthYield } = reserve;
  if (firstMonth === null) return null;

  const [first] = positions;
  const hasList = positions.length > 1;
  const editing = positions.find((position) => position.investment.id === editingId);
  const Chevron = hasList ? ChevronDown : ChevronRight;

  function handleClick() {
    if (hasList) setIsOpen((open) => !open);
    else if (first) setEditingId(first.investment.id);
  }

  return (
    <section className="flex-none overflow-hidden rounded-[14px] bg-sunken">
      <h3>
        <button
          type="button"
          onClick={handleClick}
          disabled={!first}
          aria-expanded={hasList ? isOpen : undefined}
          aria-controls={hasList && isOpen ? listId : undefined}
          className="flex w-full cursor-pointer flex-wrap items-center gap-x-4 gap-y-1.5 p-4 text-left transition-colors hover:bg-raised disabled:cursor-default disabled:hover:bg-transparent"
        >
          <RESERVE_ICON className="h-4 w-4 flex-none text-muted" aria-hidden />
          <span className="min-w-0 flex-[1_1_10rem]">
            <span className="block text-[15px] font-semibold text-ink">Reserva de emergência</span>
            <span className="block text-[13px] font-normal text-muted">
              {!first
                ? `O primeiro valor entra em ${monthShortLabel(firstMonth)}.`
                : hasList
                  ? `Rende pelo CDI, estimado hoje · ${positions.length} valores`
                  : "Rende pelo CDI, estimado hoje"}
            </span>
            {first && projection && projection.accumulatedYield > 0 && (
              <span className="money block text-[12px] font-normal text-muted">
                Em 12 meses, deve render {formatCurrencyBRL(projection.accumulatedYield)} (
                {formatCurrencyBRL(projection.netAccumulatedYield)} depois do IR), sem novos depósitos
              </span>
            )}
          </span>
          {first && (
            <>
              <span className="money text-[14px] font-normal text-good">
                +{formatCurrencyBRL(monthYield)} em {monthName(month)}
              </span>
              <span className="money ml-auto flex items-center gap-2 text-[15px] font-semibold text-ink">
                {formatCurrencyBRL(total)}
                <Chevron
                  className={cn("h-4 w-4 flex-none text-muted transition-transform", hasList && isOpen && "rotate-180")}
                  aria-hidden
                />
              </span>
            </>
          )}
        </button>
      </h3>

      {hasList && isOpen && (
        <ul id={listId} className="scroll-pill lg:max-h-48 lg:overflow-y-auto">
          {positions.map((position) => (
            <ValueRow
              key={position.investment.id}
              position={position}
              onEdit={() => setEditingId(position.investment.id)}
            />
          ))}
        </ul>
      )}

      {editing && (
        <Sheet
          variant="modal"
          title="Editar valor"
          subtitle="Vale do mês escolhido em diante; os meses anteriores não mudam"
          onClose={() => setEditingId(null)}
        >
          <InvestmentForm key={month} month={month} position={editing} onClose={() => setEditingId(null)} />
        </Sheet>
      )}
    </section>
  );
}
