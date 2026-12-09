"use client";

import { useState } from "react";

import { dayMonthLabel } from "@/lib/month";
import { cn } from "@/lib/utils";

import { ProgressChart, Sparkline, type ChartSeries } from "./progress-chart";

export interface ProgressItem {
  id: string;
  label: string;
  /** O título sob o qual o item aparece (a sessão, no caso das cargas); `null` sem grupos. */
  group: string | null;
  series: ChartSeries[];
  /** O valor mais recente, já escrito: "42,5 kg × 10". */
  latest: string;
  /** A mudança desde o primeiro registro, com o sinal; `null` com um ponto só. */
  change: { text: string; tone: "good" | "bad" | "neutral" } | null;
  /** Os últimos registros do item, do mais novo ao mais antigo, mostrados sob o gráfico quando ele está escolhido. */
  recent?: { date: string; text: string; note: string | null }[];
}

const TONE = { good: "text-good", bad: "text-bad", neutral: "text-muted" } as const;

/**
 * Uma lista de coisas que evoluem no tempo, cada uma com a linha pequena ao lado; a escolhida abre o gráfico
 * grande no topo. Serve às cargas dos exercícios e às medidas do corpo.
 */
export function ProgressList({ items }: { items: ProgressItem[] }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = items.find((item) => item.id === selectedId) ?? items[0];

  return (
    // Num card com altura máxima, o gráfico fica e só a lista rola.
    <div className="flex flex-col lg:min-h-0 lg:flex-1">
      {/* A `key` refaz o gráfico ao trocar de item: o dia lido num não vale para o outro. */}
      <ProgressChart key={selected.id} series={selected.series} />

      {selected.recent && selected.recent.length > 0 && (
        <div className="mt-4">
          <p className="eyebrow mb-1 text-[11px]">Últimos treinos</p>
          <ul className="divide-y divide-line">
            {selected.recent.map(({ date, text, note }) => (
              <li key={date} className="flex items-baseline gap-3 py-1.5 text-[13px]">
                <span className="w-12 flex-none text-muted">{dayMonthLabel(date)}</span>
                <span className="money flex-1 font-semibold text-ink">{text}</span>
                {note && <span className="money text-right text-faint">{note}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className="eyebrow mt-4 mb-1 text-[11px]" id={`${selected.id}-list-label`}>
        Toque para ver o gráfico
      </p>
      <ul
        aria-labelledby={`${selected.id}-list-label`}
        className="scroll-pill lg:-mr-3 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:pr-3"
      >
        {items.map((item, index) => {
          const isSelected = item.id === selected.id;
          return (
            <li key={item.id}>
              {item.group !== null && item.group !== items[index - 1]?.group && (
                <p className="eyebrow mt-4 mb-1 text-[11px] first:mt-0">{item.group}</p>
              )}
              <button
                type="button"
                aria-pressed={isSelected}
                onClick={() => setSelectedId(item.id)}
                className={cn(
                  "flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-[14px] px-3 py-2 text-left transition-colors",
                  isSelected ? "bg-lime-soft ring-1 ring-inset ring-lime-line" : "hover:bg-raised"
                )}
              >
                <span className="min-w-0 flex-1 break-words text-[14px] font-medium leading-tight text-ink">{item.label}</span>
                <Sparkline series={item.series} className="hidden @[24rem]:block" />
                <span className="flex-none text-right">
                  <span className="money block text-[13.5px] font-semibold text-ink">{item.latest}</span>
                  {item.change && (
                    <span className={cn("money block text-[12px]", TONE[item.change.tone])}>{item.change.text}</span>
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
