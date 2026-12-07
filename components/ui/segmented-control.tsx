"use client";

import { useEffect, useLayoutEffect, useRef } from "react";

import { cn } from "@/lib/utils";

interface SegmentedControlProps<T extends string | number> {
  options: readonly { value: T; label: React.ReactNode; title?: string }[];
  value: T;
  onChange: (value: T) => void;
  "aria-label": string;
  /** As opções dividem a largura toda, em partes iguais (formulários). */
  stretch?: boolean;
  /** Muitas opções numa linha só: texto e folgas menores, para caberem em painel estreito (implica `stretch`). */
  compact?: boolean;
}

/** Põe a pílula sob o botão marcado. Sem `animate`, ela vai direto (primeira medida, janela mudando de tamanho). */
function placePill(group: HTMLElement, pill: HTMLElement, animate: boolean) {
  const selected = group.querySelector<HTMLElement>('[role="radio"][aria-checked="true"]');
  if (!animate) pill.style.transition = "none";
  pill.style.opacity = selected ? "1" : "0";
  if (selected) {
    pill.style.transform = `translateX(${selected.offsetLeft}px)`;
    pill.style.width = `${selected.offsetWidth}px`;
  }
  if (!animate) {
    void pill.offsetWidth; // fixa a posição antes de devolver a transição
    pill.style.transition = "";
  }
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
  ...props
}: SegmentedControlProps<T>) {
  const groupRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const group = groupRef.current;
    const pill = pillRef.current;
    if (!group || !pill) return;
    placePill(group, pill, group.dataset.ready !== undefined);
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
      placePill(group, pillRef.current, false);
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
      className={cn("relative flex rounded-full border border-line p-[3px]", compact ? "w-full gap-0.5" : "gap-1")}
    >
      <span
        ref={pillRef}
        aria-hidden
        className="absolute inset-y-[3px] left-0 w-0 rounded-full bg-lime-soft ring-1 ring-inset ring-lime-line transition-[transform,width,opacity] duration-[420ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
      />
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
              "relative flex h-9 min-w-11 cursor-pointer items-center justify-center rounded-full px-3.5 text-[13px] font-medium transition-colors duration-[420ms] active:scale-[0.97]",
              stretch && "min-h-9 flex-1 px-3 py-1",
              compact && "min-w-0 flex-1 px-1 text-[12px]",
              selected ? "text-ink" : "text-muted hover:text-ink"
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
