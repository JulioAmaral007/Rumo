"use client";

import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

interface ChoiceCardsProps<T extends string> {
  options: readonly { value: T; label: string; description: string; icon: LucideIcon }[];
  /** `null`: nada escolhido ainda. */
  value: T | null;
  onChange: (value: T) => void;
  "aria-label": string;
  className?: string;
}

/**
 * Poucas opções grandes, cada uma com ícone e uma frase que explica o efeito: onde a escolha muda o formulário
 * inteiro (o tipo do gasto). Em espaço apertado, o `SegmentedControl` faz o mesmo papel.
 */
export function ChoiceCards<T extends string>({ options, value, onChange, className, ...props }: ChoiceCardsProps<T>) {
  return (
    <div role="radiogroup" aria-label={props["aria-label"]} className={cn("grid grid-cols-3 gap-2.5", className)}>
      {options.map((option) => {
        const selected = option.value === value;
        const Icon = option.icon;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option.value)}
            className={cn(
              "flex min-h-[104px] cursor-pointer flex-col items-start gap-1 rounded-[18px] p-4 text-left ring-1 ring-inset transition-[background-color,color,box-shadow,transform] active:scale-[0.98]",
              selected ? "bg-ink text-on-ink ring-ink" : "bg-sunken text-ink ring-line hover:bg-raised"
            )}
          >
            <Icon className={cn("mb-2 h-[22px] w-[22px]", selected ? "text-on-ink-accent" : "text-muted")} aria-hidden />
            <span className="text-[14px] leading-tight font-semibold">{option.label}</span>
            <span className={cn("text-[12px] leading-snug", selected ? "text-on-ink/70" : "text-muted")}>
              {option.description}
            </span>
          </button>
        );
      })}
    </div>
  );
}
