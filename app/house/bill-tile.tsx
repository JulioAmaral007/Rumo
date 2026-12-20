"use client";

import type { LucideIcon } from "lucide-react";

import { cn, formatCurrencyBRL } from "@/lib/utils";
import type { BillLine } from "@/services/house-summary.service";

const TILE_CLASS = "flex min-h-[4.75rem] flex-col justify-between gap-1.5 rounded-[18px] border p-3.5 text-left";
const BUTTON_CLASS = "cursor-pointer transition-colors";

interface BillTileProps {
  name: string;
  /** `null` = a conta variável ainda não chegou (ou a entrada não foi lançada). */
  value: number | null;
  isIncome?: boolean;
  /** Linha de baixo, em vez do valor faltando ("3 itens"). */
  note?: string;
  /** Cartão e caixinhas entram sozinhos: sem toque, com ícone e "automático". */
  icon?: LucideIcon;
  onClick?: () => void;
}

/** Um ladrilho de conta: nome em cima, valor grande embaixo. */
export function BillTile({ name, value, isIncome = false, note, icon: Icon, onClick }: BillTileProps) {
  const isPending = value === null;
  const tone = isPending
    ? "border-dashed border-bad/60 bg-transparent"
    : isIncome
      ? "border-transparent bg-lime-soft"
      : "border-line bg-sunken";

  const content = (
    <>
      <span className="flex items-start justify-between gap-2">
        <span className="text-[13px] leading-snug text-muted">{name}</span>
        {Icon && <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-faint" strokeWidth={1.8} aria-hidden />}
      </span>
      <span className="flex flex-col">
        {isPending ? (
          <span className="text-[13px] font-semibold text-bad">{isIncome ? "Lançar" : "Não chegou"}</span>
        ) : (
          <strong
            className={cn(
              "money text-[18px] leading-tight",
              isIncome ? "text-good" : value === 0 ? "text-faint" : "text-ink"
            )}
          >
            {isIncome ? `− ${formatCurrencyBRL(value)}` : formatCurrencyBRL(value)}
          </strong>
        )}
        {(note ?? Icon) && <span className="text-[11px] text-faint">{note ?? "automático"}</span>}
      </span>
    </>
  );

  return onClick ? (
    <button
      type="button"
      onClick={onClick}
      className={cn(TILE_CLASS, BUTTON_CLASS, tone, isIncome && !isPending ? "hover:bg-lime-soft/70" : "hover:bg-raised")}
    >
      {content}
    </button>
  ) : (
    <div className={cn(TILE_CLASS, tone)}>{content}</div>
  );
}

interface BillGroupTileProps {
  line: BillLine;
  onEdit: (id: string) => void;
}

/** Conta com itens (a Unimed de cada um): ocupa a linha toda, um ladrilho menor por item. */
export function BillGroupTile({ line, onEdit }: BillGroupTileProps) {
  const count = line.children.length;

  return (
    <div className="col-span-full flex flex-col gap-2 rounded-[18px] border border-line bg-sunken p-2">
      <button
        type="button"
        onClick={() => onEdit(line.bill.id)}
        className={cn(BUTTON_CLASS, "flex flex-wrap items-baseline justify-between gap-x-3 rounded-[12px] px-1.5 py-1 text-left hover:bg-raised")}
      >
        <span className="text-[13px] text-muted">
          {line.bill.name} <span className="text-[11px] text-faint">· {count} {count === 1 ? "item" : "itens"}</span>
        </span>
        <strong className="money text-[18px] text-ink">{formatCurrencyBRL(line.value ?? 0)}</strong>
      </button>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(7rem,1fr))] gap-1.5">
        {line.children.map((child) => (
          <button
            key={child.bill.id}
            type="button"
            onClick={() => onEdit(child.bill.id)}
            className={cn(
              BUTTON_CLASS,
              "flex min-h-11 flex-col justify-center rounded-[12px] px-3 py-2 text-left hover:bg-raised",
              child.value === null ? "border border-dashed border-bad/60" : "bg-surface"
            )}
          >
            <span className="text-[12px] leading-snug text-muted">{child.bill.name}</span>
            {child.value === null ? (
              <span className="text-[12px] font-semibold text-bad">Não chegou</span>
            ) : (
              <span className="money text-[14px] font-semibold text-ink">{formatCurrencyBRL(child.value)}</span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
