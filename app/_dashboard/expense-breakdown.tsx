"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

import { formatHours } from "@/lib/hours";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import { getWorkMinutes } from "@/services/income.service";
import type { BreakdownItem } from "@/types/expense";

/** Cores das fatias, em ordem fixa (validada para daltonismo). O que passar disso vira "Outros". */
const COLORS = ["bg-slice-1", "bg-slice-2", "bg-slice-3", "bg-slice-4"];
const OTHERS_COLOR = "bg-slice-rest";
const OTHERS_ID = "others";

const percent = new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 0 });

const KIND_TAG = { fixed: null, installment: "parcela", single: "avulso" } as const;

/** Acima disto, as horas de trabalho aparecem cheias: "52h" lê melhor que "51h40". */
const WHOLE_HOURS_FROM = 10 * 60;

/** Quanto trabalho, no valor da hora de hoje, paga o gasto: "12h30 de trabalho". */
function workLabel(amount: number, hourlyRate: number): string | null {
  const minutes = getWorkMinutes(amount, hourlyRate);
  if (minutes === null) return null;
  return `${formatHours(minutes >= WHOLE_HOURS_FROM ? Math.round(minutes / 60) * 60 : minutes)} de trabalho`;
}

const rowGrid = "grid grid-cols-[10px_minmax(0,1fr)_auto_2.5rem] items-center gap-2.5";

/**
 * A fatia de cada gasto no mês, numa barra só. Tocar num pedaço ou na legenda leva os números ao painel
 * abaixo dela.
 */
export function ExpenseBreakdown({ items, hourlyRate }: { items: BreakdownItem[]; hourlyRate: number }) {
  const [activeId, setActiveId] = useState<string | null>(null);
  // Começa aberto: o card tem a altura dos vizinhos e o espaço que sobra mostra o resto dos gastos.
  const [showOthers, setShowOthers] = useState(true);

  // Com um só a mais, ele aparece pelo nome em vez de virar "Outros".
  const namedCount = items.length === COLORS.length + 1 ? items.length - 1 : COLORS.length;
  const rest = items.slice(namedCount);
  const slices = items.slice(0, namedCount).map((item, index) => ({ ...item, color: COLORS[index] }));
  if (rest.length > 0) {
    slices.push({
      id: OTHERS_ID,
      name: rest.length === 1 ? rest[0].name : `Outros ${rest.length}`,
      amount: rest.reduce((sum, item) => sum + item.amount, 0),
      share: rest.reduce((sum, item) => sum + item.share, 0),
      kind: null,
      color: OTHERS_COLOR,
    });
  }
  const active = slices.find((slice) => slice.id === activeId) ?? slices[0];
  if (!active) return null;
  const activeTag = active.kind ? KIND_TAG[active.kind] : null;
  const activeWork = workLabel(active.amount, hourlyRate);

  // Só no mouse: no toque, o pedaço escolhido continua em destaque depois que o dedo sai.
  function clearOnMouseLeave(event: React.PointerEvent) {
    if (event.pointerType === "mouse") setActiveId(null);
  }

  return (
    <div className="flex flex-1 flex-col">
      {/* Os pedaços repetem a legenda de baixo, que é o caminho pelo teclado. */}
      <div
        className="flex h-14 gap-[3px] overflow-hidden rounded-[14px]"
        onPointerLeave={clearOnMouseLeave}
        aria-hidden
      >
        {slices.map((slice) => (
          <span
            key={slice.id}
            onClick={() => setActiveId(slice.id)}
            onPointerEnter={(event) => event.pointerType === "mouse" && setActiveId(slice.id)}
            className={cn(
              "min-w-1.5 basis-0 cursor-pointer rounded-[5px] transition-[opacity,flex-grow] duration-500",
              slice.color,
              activeId !== null && slice.id !== active.id && "opacity-40"
            )}
            style={{ flexGrow: slice.amount }}
          />
        ))}
      </div>

      <p className="mt-3.5 flex flex-wrap items-baseline gap-x-3 gap-y-0.5 rounded-2xl bg-sunken px-4 py-3 text-[13px] text-muted">
        <span className="min-w-0 text-[15px] font-semibold text-ink">
          {active.name}
          {activeTag && <span className="ml-1.5 text-[12px] font-normal text-muted">{activeTag}</span>}
        </span>
        <span className="money text-[15px] text-ink">{formatCurrencyBRL(active.amount)}</span>
        {/* Quem ganha por hora pensa em horas: o gasto também em trabalho, no valor da hora de hoje. */}
        {activeWork && <span>{activeWork}</span>}
        <span className="ml-auto">{percent.format(active.share)} do mês</span>
      </p>

      {/* A legenda traz todos os valores: nada depende de tocar nem só da cor. */}
      <ul className="mt-2 flex flex-1 flex-col" onPointerLeave={clearOnMouseLeave}>
        {slices.map((slice) => {
          const expands = slice.id === OTHERS_ID && rest.length > 1;
          const tag = slice.kind ? KIND_TAG[slice.kind] : null;
          const work = workLabel(slice.amount, hourlyRate);
          const detail = [tag, work].filter(Boolean).join(" · ");
          return (
            <li key={slice.id} className={cn(expands && showOthers && "flex flex-1 flex-col")}>
              <button
                type="button"
                onClick={() => {
                  setActiveId(slice.id);
                  if (expands) setShowOthers((value) => !value);
                }}
                onPointerEnter={(event) => event.pointerType === "mouse" && setActiveId(slice.id)}
                aria-expanded={expands ? showOthers : undefined}
                className={cn(
                  rowGrid,
                  "min-h-11 w-full cursor-pointer rounded-xl px-2.5 py-1.5 text-left transition-colors",
                  activeId === slice.id && "bg-sunken"
                )}
              >
                <span className={cn("h-2.5 w-2.5 rounded-[3px]", slice.color)} />
                <span className="flex min-w-0 flex-wrap items-center gap-x-1.5">
                  <span className="max-w-full truncate text-[14px] font-medium text-ink">{slice.name}</span>
                  {expands && (
                    <ChevronDown
                      className={cn("h-3.5 w-3.5 flex-none text-muted transition-transform", showOthers && "rotate-180")}
                    />
                  )}
                  {/* Tipo e horas de trabalho na linha de baixo: no card estreito não cortam o nome. */}
                  {detail && <span className="basis-full text-[12px] text-muted">{detail}</span>}
                </span>
                <span className="money text-right text-[14px] font-semibold text-ink">
                  {formatCurrencyBRL(slice.amount)}
                </span>
                <span className="text-right text-[12px] text-muted">{percent.format(slice.share)}</span>
              </button>
              {expands && showOthers && (
                // A partir de 1024px a lista fica solta dentro do espaço que sobra: não estica o card e rola se
                // não couber. Abaixo disso, entra toda na página.
                <div className="lg:relative lg:min-h-24 lg:flex-1">
                  <ul className="scroll-pill mb-1 lg:absolute lg:inset-0 lg:-mr-3 lg:mb-0 lg:overflow-y-auto lg:pr-3">
                    {rest.map((item) => (
                      <li key={item.id} className={cn(rowGrid, "py-1.5 pr-2.5 pl-2.5 text-[13px] text-muted")}>
                        <span className="h-2 w-2 justify-self-center rounded-full bg-slice-rest" />
                        <span className="flex min-w-0 items-center gap-x-1.5">
                          <span className="truncate">{item.name}</span>
                          {item.kind && KIND_TAG[item.kind] && (
                            <span className="flex-none text-[12px]">{KIND_TAG[item.kind]}</span>
                          )}
                        </span>
                        <span className="money text-right text-ink">{formatCurrencyBRL(item.amount)}</span>
                        <span className="text-right text-[12px]">{percent.format(item.share)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
