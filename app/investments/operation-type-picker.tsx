"use client";

import { Minus, Plus } from "lucide-react";

import { cn } from "@/lib/utils";

export type OperationType = "buy" | "sell";

const OPTIONS = [
  { value: "buy", label: "Compra", description: "Aumenta a posição e refaz o preço médio", icon: Plus },
  { value: "sell", label: "Venda", description: "Reduz a posição e realiza o resultado", icon: Minus },
] as const;

interface OperationTypePickerProps {
  value: OperationType;
  onChange: (value: OperationType) => void;
}

/** Compra ou venda: duas opções largas. No celular são só o nome, de `sm` em diante o ícone e o efeito de cada uma. */
export function OperationTypePicker({ value, onChange }: OperationTypePickerProps) {
  return (
    <div role="radiogroup" aria-label="Tipo de operação" className="grid grid-cols-2 gap-2.5">
      {OPTIONS.map((option) => {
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
              "flex min-h-12 cursor-pointer items-center justify-center gap-3 rounded-[18px] px-4 py-2.5 text-left ring-1 ring-inset transition-[background-color,color,box-shadow,transform] active:scale-[0.98] sm:min-h-[76px] sm:justify-start sm:py-3.5",
              selected ? "bg-ink text-on-ink ring-ink" : "bg-sunken text-ink ring-line hover:bg-raised"
            )}
          >
            <Icon className={cn("hidden h-[22px] w-[22px] flex-none sm:block", selected ? "text-on-ink-accent" : "text-muted")} aria-hidden />
            <span className="min-w-0">
              <span className="block text-[15px] leading-tight font-semibold">{option.label}</span>
              <span className={cn("mt-1 hidden text-[12.5px] leading-snug sm:block", selected ? "text-on-ink/70" : "text-muted")}>
                {option.description}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
