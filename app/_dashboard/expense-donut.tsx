"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

import { cn, formatCurrencyBRL } from "@/lib/utils";
import type { BreakdownItem } from "@/types/expense";

/** Cores das fatias, em ordem fixa (validada para daltonismo). O que passar disso vira "Outros". */
const SLICES = [
  { stroke: "var(--slice-1)", dot: "bg-slice-1" },
  { stroke: "var(--slice-2)", dot: "bg-slice-2" },
  { stroke: "var(--slice-3)", dot: "bg-slice-3" },
  { stroke: "var(--slice-4)", dot: "bg-slice-4" },
];
const OTHERS = { stroke: "var(--faint)", dot: "bg-faint" };
const OTHERS_ID = "others";

const RADIUS = 72;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const GAP = 3;

const percent = new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 0 });

/** Rosca: a fatia de cada gasto no mês. Tocar numa fatia ou na legenda leva os números ao centro. */
export function ExpenseDonut({ items }: { items: BreakdownItem[] }) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [showOthers, setShowOthers] = useState(false);

  // Com um só a mais, ele aparece pelo nome em vez de virar "Outros".
  const namedCount = items.length === SLICES.length + 1 ? items.length - 1 : SLICES.length;
  const rest = items.slice(namedCount);
  const slices = items.slice(0, namedCount).map((item, index) => ({ ...item, ...SLICES[index] }));
  if (rest.length > 0) {
    slices.push({
      id: OTHERS_ID,
      name: rest.length === 1 ? rest[0].name : `Outros ${rest.length}`,
      amount: rest.reduce((sum, item) => sum + item.amount, 0),
      share: rest.reduce((sum, item) => sum + item.share, 0),
      kind: null,
      ...OTHERS,
    });
  }
  const active = slices.find((slice) => slice.id === activeId) ?? slices[0];
  if (!active) return null;

  return (
    <div className="@container">
      <div className="flex flex-col items-center gap-3 @md:flex-row @md:gap-5">
        <div className="relative h-44 w-44 flex-none">
          <svg viewBox="0 0 180 180" className="h-full w-full -rotate-90" aria-hidden>
            {slices.map((slice, index) => {
              const before = slices.slice(0, index).reduce((sum, item) => sum + item.share, 0);
              const length = slice.share * CIRCUMFERENCE;
              const visible = Math.max(length - (slices.length > 1 ? GAP : 0), 1);
              const selected = slice.id === active.id;
              return (
                <circle
                  key={slice.id}
                  cx="90"
                  cy="90"
                  r={RADIUS}
                  fill="none"
                  stroke={slice.stroke}
                  strokeWidth={selected ? 28 : 22}
                  strokeDasharray={`${visible} ${CIRCUMFERENCE - visible}`}
                  strokeDashoffset={-before * CIRCUMFERENCE}
                  onClick={() => setActiveId(slice.id)}
                  onPointerEnter={(event) => event.pointerType === "mouse" && setActiveId(slice.id)}
                  className="cursor-pointer transition-[stroke-width] duration-200"
                  style={{ pointerEvents: "stroke" }}
                />
              );
            })}
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-9 text-center">
            <span className="w-full truncate text-[11.5px] text-muted">{active.name}</span>
            <span className="money text-[19px] font-bold leading-tight text-ink [font-variant-numeric:proportional-nums]">
              {formatCurrencyBRL(active.amount)}
            </span>
            <span className="text-[11px] text-muted">{percent.format(active.share)} do mês</span>
          </div>
        </div>

        {/* A legenda traz todos os valores: nada depende de tocar nem só da cor. */}
        <ul className="w-full min-w-0 flex-1">
          {slices.map((slice) => {
            const expands = slice.id === OTHERS_ID && rest.length > 1;
            return (
              <li key={slice.id}>
                <button
                  type="button"
                  onClick={() => {
                    setActiveId(slice.id);
                    if (expands) setShowOthers((value) => !value);
                  }}
                  onPointerEnter={(event) => event.pointerType === "mouse" && setActiveId(slice.id)}
                  aria-expanded={expands ? showOthers : undefined}
                  className={cn(
                    "flex h-8 w-full cursor-pointer items-center gap-2 rounded-md px-2 text-left text-[12.5px] transition-colors",
                    slice.id === active.id && "bg-sunken"
                  )}
                >
                  <span className={cn("h-2.5 w-2.5 flex-none rounded-[3px]", slice.dot)} />
                  <span className="flex min-w-0 flex-1 items-center gap-1">
                    <span className="truncate font-medium text-ink">{slice.name}</span>
                    {slice.kind === "installment" && <span className="flex-none text-[11px] text-muted">parcela</span>}
                    {slice.kind === "single" && <span className="flex-none text-[11px] text-muted">avulso</span>}
                    {expands && (
                      <ChevronDown
                        className={cn("h-3.5 w-3.5 flex-none text-muted transition-transform", showOthers && "rotate-180")}
                      />
                    )}
                  </span>
                  <span className="money flex-none text-[13px] font-bold text-ink">
                    {formatCurrencyBRL(slice.amount)}
                  </span>
                  <span className="w-8 flex-none text-right text-[11px] tabular-nums text-muted">
                    {percent.format(slice.share)}
                  </span>
                </button>
                {expands && showOthers && (
                  <ul className="mb-1">
                    {rest.map((item) => (
                      <li key={item.id} className="flex h-7 items-center gap-2 pl-6.5 pr-2 text-[12px] text-muted">
                        <span className="min-w-0 flex-1 truncate">{item.name}</span>
                        <span className="money flex-none text-ink">{formatCurrencyBRL(item.amount)}</span>
                        <span className="w-8 flex-none text-right text-[11px] tabular-nums">
                          {percent.format(item.share)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
