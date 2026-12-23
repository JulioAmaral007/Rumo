"use client";

import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

interface AssetTypePickerProps<T extends string> {
  options: readonly { value: T; label: string; icon: LucideIcon }[];
  value: T;
  onChange: (value: T) => void;
  "aria-label": string;
}

/**
 * Os tipos de ativo, quatro por linha: no celular o ícone fica sobre o nome (cabem os sete sem rolar para o lado) e de
 * `sm` em diante ficam lado a lado. A escolhida é a pílula cheia de `ink` do resto do app, com o ícone em lime.
 */
export function AssetTypePicker<T extends string>({ options, value, onChange, ...props }: AssetTypePickerProps<T>) {
  return (
    <div role="radiogroup" aria-label={props["aria-label"]} className="grid grid-cols-4 gap-2">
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
              "flex min-h-16 min-w-0 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-[16px] px-1.5 text-[12.5px] font-medium ring-1 ring-inset transition-[background-color,color,box-shadow,transform] active:scale-[0.97] sm:min-h-14 sm:flex-row sm:gap-2.5 sm:px-3 sm:text-[13px]",
              selected ? "bg-ink text-on-ink ring-ink" : "bg-sunken text-ink ring-line hover:bg-raised"
            )}
          >
            <Icon className={cn("h-5 w-5 flex-none", selected ? "text-on-ink-accent" : "text-muted")} aria-hidden />
            <span className="min-w-0 truncate">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
