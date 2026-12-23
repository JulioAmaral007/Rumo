"use client";

import { useEffect, useLayoutEffect, useRef } from "react";

import { cn } from "@/lib/utils";

import { PILL_OPTION, PILL_OPTION_IDLE, PILL_OPTION_SELECTED, PILL_THUMB, PILL_TRACK } from "./pill-styles";
import { placePill } from "./place-pill";

interface SegmentedControlProps<T extends string | number> {
  options: readonly { value: T; label: React.ReactNode; title?: string }[];
  value: T;
  onChange: (value: T) => void;
  "aria-label": string;
  /** As opções dividem a largura toda, em partes iguais (formulários). */
  stretch?: boolean;
  /** Muitas opções para uma linha: viram uma grade de quatro por linha, na largura toda (painel estreito). */
  compact?: boolean;
  /** Direto sobre o fundo da página: o trilho é da cor do card. Dentro de um card ele é rebaixado. */
  onPage?: boolean;
}

function findSelected(group: HTMLElement) {
  return group.querySelector<HTMLElement>('[role="radio"][aria-checked="true"]');
}

/**
 * Poucas opções lado a lado, uma sempre escolhida. A pílula é um elemento só, que desliza de uma opção à outra com
 * uma transição de CSS (como no menu de páginas); até o JavaScript medir, a opção marcada desenha a própria
 * (`[data-pill-group]` em globals.css).
 */
export function SegmentedControl<T extends string | number>({
  options,
  value,
  onChange,
  stretch = false,
  compact = false,
  onPage = false,
  ...props
}: SegmentedControlProps<T>) {
  const groupRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const group = groupRef.current;
    const pill = pillRef.current;
    if (!group || !pill) return;
    placePill(pill, findSelected(group), group.dataset.ready !== undefined);
    group.dataset.ready = "";
  }, [value, options]);

  // A largura das opções muda com a janela e quando a fonte chega: a pílula acompanha, sem deslizar.
  useEffect(() => {
    const group = groupRef.current;
    if (!group) return;
    let width = group.offsetWidth;
    const observer = new ResizeObserver(() => {
      if (group.offsetWidth === width || !pillRef.current) return;
      width = group.offsetWidth;
      placePill(pillRef.current, findSelected(group), false);
    });
    observer.observe(group);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={groupRef}
      data-pill-group
      role="radiogroup"
      aria-label={props["aria-label"]}
      // O raio da grade acompanha o da pílula (22px) mais a folga de 4px.
      className={cn(PILL_TRACK, !onPage && "bg-sunken", compact && "grid w-full grid-cols-4 rounded-[27px]")}
    >
      <span ref={pillRef} aria-hidden className={PILL_THUMB} />
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={option.title}
            title={option.title}
            onClick={() => onChange(option.value)}
            className={cn(
              PILL_OPTION,
              "px-3.5 active:scale-[0.97]",
              stretch && "min-h-11 flex-1 px-3 py-1",
              compact && "min-w-0 px-1 text-[12.5px]",
              selected ? PILL_OPTION_SELECTED : PILL_OPTION_IDLE
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
